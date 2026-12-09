import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { pickEvidence } from '../../tasks/uploads';
import {
  CalendarIcon,
  CheckCircleIcon,
  FileTextIcon,
  MessageIcon,
  PinIcon,
} from '../../tasks/components/TaskIcons';
import { FamilyIcon, WhatsAppIcon } from '../../family/FamilyIcons';
import { PhoneIcon } from '../../profile/ProfileIcons';
import { WalletIcon } from '../../profile/SettingsIcons';
import { refreshFamilyCases, useFamilyCases } from '../../family/store';
import { refreshAssignments } from '../assignmentsStore';
import {
  ApiAssignmentDetail,
  ASSIGNMENT_DOC_TYPES,
  AssignmentDocType,
  fetchAssignmentDetail,
  respondToAssignment,
  uploadAssignmentDocument,
} from '../services/volunteerApiService';
import { ASSIGNMENT_STATUS_META, ROLE_LABEL, formatDateTime } from './AssignmentsScreen';

const NAVY = '#082855';
const BLUE = '#1E56A0';
const MUTED = '#6B7C96';
const RED = '#D32F2F';
const GREEN = '#1B7F3B';
const AMBER = '#B8760A';

const DOC_LABEL: Record<AssignmentDocType, string> = {
  DEATH_CERTIFICATE: 'Death Certificate',
  ID_PROOF: 'ID Proof',
  ADDRESS_PROOF: 'Address Proof',
  CREMATION_PROOF: 'Cremation Proof',
  CONSENT_FORM: 'Consent Form',
  BILL: 'Bill',
  OTHER: 'Other',
};

/** Same wording the family sees for each case status (backend utils/statusLabels.ts). */
const CASE_STATUS_LABEL: Record<string, string> = {
  NEW: 'Request Received',
  UNDER_VERIFICATION: 'Verifying Details',
  APPROVED: 'Approved — Arranging Support',
  VOLUNTEER_ASSIGNED: 'Volunteer Assigned',
  TRANSPORT_ARRANGED: 'Transport Arranged',
  CREMATION_IN_PROGRESS: 'Cremation In Progress',
  CREMATION_COMPLETED: 'Cremation Completed',
  DOCS_UPLOADED: 'Documents Uploaded',
  CLOSED: 'Case Closed',
  REJECTED: 'Request Could Not Be Approved',
  CANCELLED: 'Request Cancelled',
};

/** A case only ever moves forward along this order. */
const CASE_ORDER = [
  'NEW',
  'UNDER_VERIFICATION',
  'APPROVED',
  'VOLUNTEER_ASSIGNED',
  'TRANSPORT_ARRANGED',
  'CREMATION_IN_PROGRESS',
  'CREMATION_COMPLETED',
  'DOCS_UPLOADED',
  'CLOSED',
];
const at = (status: string) => CASE_ORDER.indexOf(status);

/** The volunteer's journey on an accepted case; a step is done once the case reaches its status. */
const STEPS: Array<{ label: string; doneFrom: number; activeStatus?: string }> = [
  { label: 'You accepted the case', doneFrom: -1 },
  { label: 'Transport arranged', doneFrom: at('TRANSPORT_ARRANGED') },
  { label: 'Cremation', doneFrom: at('CREMATION_COMPLETED'), activeStatus: 'CREMATION_IN_PROGRESS' },
  { label: 'Documents uploaded', doneFrom: at('DOCS_UPLOADED') },
  { label: 'Case closed', doneFrom: at('CLOSED') },
];

/** What the volunteer should do now, by how far the case has got. */
const nextSteps = (caseStatus: string): string[] => {
  const reached = at(caseStatus);
  if (reached < at('TRANSPORT_ARRANGED')) {
    return [
      'Call your case manager and confirm the time and place.',
      'Reach the pickup address on time.',
      'Tell your case manager at once if anything changes.',
    ];
  }
  if (reached < at('CREMATION_COMPLETED')) {
    return [
      'Follow your case manager’s instructions at the service.',
      'Upload photos as proof of the service.',
      'Add any money you spend in the Account Section.',
    ];
  }
  if (reached < at('CLOSED')) {
    return ['Upload the cremation proof and other documents.', 'Add any remaining expenses.'];
  }
  return [];
};

const lastTen = (phone?: string) => (phone ?? '').replace(/\D/g, '').slice(-10);

const humanize = (event: string) =>
  event
    .replace(/^case\./, '')
    .replace(/[._]/g, ' ')
    .replace(/^\w/, c => c.toUpperCase());

export const AssignmentDetailScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'AssignmentDetail'>>();
  const { params } = useRoute<ScreenRouteProp<'AssignmentDetail'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const [detail, setDetail] = useState<ApiAssignmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [justAccepted, setJustAccepted] = useState(false);
  const [docType, setDocType] = useState<AssignmentDocType>('CREMATION_PROOF');
  const familyCases = useFamilyCases();

  const load = useCallback(async (quiet = false) => {
    if (!quiet) {
      setLoading(true);
      setError('');
    }
    try {
      setDetail(await fetchAssignmentDetail(params.assignmentId));
    } catch (e: any) {
      if (!quiet) setError(e?.message || 'Could not load the assignment.');
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [params.assignmentId]);

  useEffect(() => {
    load();
  }, [load]);

  const status = detail?.assignment.status;
  const onCase = status === 'ACCEPTED' || status === 'COMPLETED';

  // Documents, Account Section and Live Event work on the volunteer's case list; make sure this
  // case is in it (it appears there once the assignment is accepted).
  useEffect(() => {
    if (onCase) refreshFamilyCases();
  }, [onCase]);

  const respond = (response: 'ACCEPTED' | 'DECLINED') => {
    const go = async () => {
      setBusy(true);
      try {
        await respondToAssignment(params.assignmentId, response);
        if (response === 'ACCEPTED') setJustAccepted(true);
        await load(true);
        // Home badge, Schedule and Profile numbers follow at once.
        refreshAssignments();
      } catch (e: any) {
        Alert.alert(t('Could not update'), t(e?.message || 'Please try again.'));
      } finally {
        setBusy(false);
      }
    };
    if (response === 'DECLINED') {
      Alert.alert(t('Decline assignment?'), t('The office will be told you cannot take this case.'), [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Decline'), style: 'destructive', onPress: go },
      ]);
    } else {
      Alert.alert(t('Accept this case?'), t('The office will count on you for this service.'), [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Accept'), onPress: go },
      ]);
    }
  };

  const upload = async (source: 'camera' | 'gallery' | 'files') => {
    try {
      const kind = source === 'files' ? 'document' : 'photo';
      const files = await pickEvidence(kind, source);
      if (!files.length) {
        return;
      }
      setBusy(true);
      for (const f of files) {
        await uploadAssignmentDocument(
          params.assignmentId,
          { uri: f.uri, name: f.name, type: f.mimeType || (kind === 'document' ? 'application/pdf' : 'image/jpeg') },
          docType,
          docType === 'CREMATION_PROOF',
        );
      }
      await load(true);
      Alert.alert(t('Uploaded'), t('Document uploaded successfully.'));
    } catch (e: any) {
      Alert.alert(t('Upload failed'), t(e?.message || 'Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const chooseSource = () =>
    Alert.alert(t('Upload Document'), t(DOC_LABEL[docType]), [
      { text: t('Camera'), onPress: () => upload('camera') },
      { text: t('Gallery'), onPress: () => upload('gallery') },
      { text: t('PDF File'), onPress: () => upload('files') },
      { text: t('Cancel'), style: 'cancel' },
    ]);

  const open = (url: string) =>
    Linking.openURL(url).catch(() => Alert.alert(t('Could not open'), t('Please try again.')));
  const call = (phone?: string) => phone && open(`tel:${phone}`);
  const whatsapp = (phone?: string) => lastTen(phone) && open(`https://wa.me/91${lastTen(phone)}`);

  const a = detail?.assignment;
  const meta = a ? ASSIGNMENT_STATUS_META[a.status] ?? ASSIGNMENT_STATUS_META.ASSIGNED : null;
  const pickup = detail?.pickup;
  const pickupText = pickup ? [pickup.address, pickup.area, pickup.city, pickup.state, pickup.pincode].filter(Boolean).join(', ') : '';
  const caseStatus = detail?.case.status ?? '';
  const caseLabel = CASE_STATUS_LABEL[caseStatus] ?? caseStatus;
  const caseReady = Boolean(a && familyCases.some(item => item.id === a.caseId));

  /* ------------------------------------------------------------------ pieces */

  const card = (children: React.ReactNode, extra?: object) => (
    <View style={[styles.card, { borderRadius: s(16), padding: s(16), marginTop: s(14) }, extra]}>{children}</View>
  );

  const heading = (text: string) => (
    <Text allowFontScaling={false} style={[styles.title, { fontSize: fs(23), marginBottom: s(4) }]}>{t(text)}</Text>
  );

  const infoRow = (icon: React.ReactNode, label: string, value?: string) => (
    <View key={label} style={[styles.row, { marginTop: s(12) }]}>
      <View style={[styles.iconDot, { width: s(40), height: s(40), borderRadius: s(20) }]}>{icon}</View>
      <View style={{ flex: 1, marginLeft: s(10) }}>
        <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(17) }]}>{t(label)}</Text>
        <Text allowFontScaling={false} style={[styles.value, { fontSize: fs(21) }]}>{value || '-'}</Text>
      </View>
    </View>
  );

  const banner = (color: string, bg: string, title: string, body: string) => (
    <View style={[styles.banner, { backgroundColor: bg, borderColor: color, borderRadius: s(14), padding: s(14), marginTop: s(14) }]}>
      <Text allowFontScaling={false} style={[styles.bannerTitle, { color, fontSize: fs(22) }]}>{t(title)}</Text>
      <Text allowFontScaling={false} style={[styles.bannerBody, { fontSize: fs(19), marginTop: s(4) }]}>{t(body)}</Text>
    </View>
  );

  type Action = { key: string; label: string; icon: React.ReactNode; onPress: () => void; enabled?: boolean };
  const action = (key: string, label: string, icon: React.ReactNode, onPress: () => void, enabled = true): Action => ({
    key,
    label,
    icon,
    onPress,
    enabled,
  });
  // Three tiles to a row; the last row stays left-aligned.
  const renderAction = ({ key, label, icon, onPress, enabled = true }: Action, index: number) => (
    <TouchableOpacity
      key={key}
      disabled={!enabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t(label)}
      accessibilityState={{ disabled: !enabled }}
      style={[
        styles.action,
        { borderRadius: s(14), paddingVertical: s(12), marginBottom: s(10), marginRight: index % 3 === 2 ? 0 : '2%' },
        !enabled && { opacity: 0.45 },
      ]}>
      <View style={[styles.actionIcon, { width: s(52), height: s(52), borderRadius: s(26) }]}>{icon}</View>
      <Text allowFontScaling={false} numberOfLines={2} style={[styles.actionText, { fontSize: fs(18), marginTop: s(6) }]}>
        {t(label)}
      </Text>
    </TouchableOpacity>
  );

  const contactRow = (label: string, name?: string, phone?: string, withWhatsApp = false) => (
    <View key={label} style={[styles.row, { marginTop: s(12) }]}>
      <View style={{ flex: 1 }}>
        <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(17) }]}>{t(label)}</Text>
        <Text allowFontScaling={false} style={[styles.value, { fontSize: fs(21) }]}>{name || '-'}</Text>
        {phone ? (
          <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(18) }]}>{phone}</Text>
        ) : null}
      </View>
      {phone ? (
        <>
          {withWhatsApp ? (
            <TouchableOpacity
              onPress={() => whatsapp(phone)}
              accessibilityRole="button"
              accessibilityLabel={`${t('WhatsApp')} ${name ?? ''}`}
              style={[styles.roundBtn, styles.waBtn, { width: s(46), height: s(46), borderRadius: s(23), marginLeft: s(8) }]}>
              <WhatsAppIcon size={s(24)} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            onPress={() => call(phone)}
            accessibilityRole="button"
            accessibilityLabel={`${t('Call')} ${name ?? ''}`}
            style={[styles.roundBtn, styles.callBtn, { width: s(46), height: s(46), borderRadius: s(23), marginLeft: s(8) }]}>
            <PhoneIcon size={s(22)} color="#FFFFFF" />
          </TouchableOpacity>
        </>
      ) : null}
    </View>
  );

  const progress = () => {
    const reached = at(caseStatus);
    const current = STEPS.findIndex(step => reached < step.doneFrom);
    return card(
      <>
        {heading('Case Progress')}
        {STEPS.map((step, i) => {
          const done = reached >= step.doneFrom;
          const isCurrent = i === current;
          const color = done ? GREEN : isCurrent ? BLUE : '#B8C4D6';
          const note = isCurrent ? (caseStatus === step.activeStatus ? 'In progress' : 'Next') : '';
          return (
            <View key={step.label} style={styles.row}>
              <View style={{ alignItems: 'center', width: s(30) }}>
                <View
                  style={[
                    styles.stepDot,
                    { width: s(22), height: s(22), borderRadius: s(11), borderColor: color, marginTop: s(10) },
                    done && { backgroundColor: GREEN },
                  ]}>
                  {done ? <CheckCircleIcon size={s(22)} color="#FFFFFF" /> : null}
                </View>
                {i < STEPS.length - 1 ? (
                  <View style={[styles.stepLine, { height: s(22), backgroundColor: done ? GREEN : '#DCE3EE' }]} />
                ) : null}
              </View>
              <View style={[styles.row, { flex: 1, marginLeft: s(8), marginTop: s(8) }]}>
                <Text
                  allowFontScaling={false}
                  style={[styles.value, { fontSize: fs(20), flex: 1, color: done || isCurrent ? NAVY : MUTED }]}>
                  {t(step.label)}
                </Text>
                {note ? (
                  <Text allowFontScaling={false} style={[styles.stepNote, { fontSize: fs(16), color: BLUE }]}>{t(note)}</Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </>,
    );
  };

  /* ------------------------------------------------------------------ screen */

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t('Assignment Details')}
      subtitle={detail?.case?.caseId ?? ''}
      active="tasks">
      {loading ? (
        <ActivityIndicator color={BLUE} style={{ marginTop: s(40) }} />
      ) : error || !detail || !a || !meta ? (
        <View style={{ alignItems: 'center', marginTop: s(30) }}>
          <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(22), textAlign: 'center' }]}>{t(error || 'Not found')}</Text>
          <TouchableOpacity onPress={() => load()} style={[styles.primaryBtn, { marginTop: s(14), borderRadius: s(12), paddingVertical: s(10), paddingHorizontal: s(26) }]}>
            <Text allowFontScaling={false} style={[styles.primaryText, { fontSize: fs(21) }]}>{t('Try Again')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {/* Case summary */}
          <View style={[styles.card, { borderRadius: s(16), padding: s(16), marginTop: s(8) }]}>
            <View style={styles.rowBetween}>
              <Text allowFontScaling={false} style={[styles.title, { fontSize: fs(26), flex: 1 }]}>{detail.case.caseId}</Text>
              <View style={{ backgroundColor: meta.bg, borderRadius: s(12), paddingHorizontal: s(10), paddingVertical: s(4) }}>
                <Text allowFontScaling={false} style={[styles.badgeText, { color: meta.color, fontSize: fs(17) }]}>{t(meta.label)}</Text>
              </View>
            </View>
            <View style={[styles.row, { marginTop: s(8), flexWrap: 'wrap' }]}>
              <View style={[styles.pill, { borderRadius: s(10), paddingHorizontal: s(10), paddingVertical: s(3), marginRight: s(8), marginTop: s(4) }]}>
                <Text allowFontScaling={false} style={[styles.pillText, { fontSize: fs(17) }]}>
                  {t('Role')}: {t(ROLE_LABEL[a.role] ?? a.role)}
                </Text>
              </View>
              {detail.case.priority ? (
                <View style={[styles.pill, { borderRadius: s(10), paddingHorizontal: s(10), paddingVertical: s(3), marginTop: s(4) }]}>
                  <Text allowFontScaling={false} style={[styles.pillText, { fontSize: fs(17) }]}>
                    {t('Priority')}: {t(detail.case.priority)}
                  </Text>
                </View>
              ) : null}
            </View>
            {infoRow(<CalendarIcon size={s(22)} color={BLUE} />, 'Scheduled', formatDateTime(detail.case.scheduledAt))}
            {infoRow(<CheckCircleIcon size={s(22)} color={BLUE} />, 'Case Status', t(caseLabel))}
            {infoRow(<PinIcon size={s(22)} color={BLUE} />, 'Pickup Address', pickupText)}
            {a.note ? infoRow(<MessageIcon size={s(22)} color={BLUE} />, 'Note from office', a.note) : null}
          </View>

          {/* Banners by assignment state */}
          {status === 'ASSIGNED'
            ? banner(BLUE, '#EEF3FC', 'New case for you', 'Read the details, then accept if you can take this case or decline so the office can find someone else.')
            : null}
          {status === 'ACCEPTED' && justAccepted
            ? banner(GREEN, '#EEF8F0', 'Thank you for accepting', 'The office knows you are on this case. Follow the steps below.')
            : null}
          {status === 'COMPLETED'
            ? banner(GREEN, '#EEF8F0', 'Sewa completed', 'Thank you for your service. Your documents and expenses for this case stay available below.')
            : null}
          {status === 'DECLINED' ? banner(RED, '#FDF0F0', 'You declined this case', 'The office has been told and will assign someone else.') : null}
          {status === 'WITHDRAWN'
            ? banner(AMBER, '#FEF7E8', 'Assignment withdrawn', 'The office has taken you off this case. Nothing more is needed from you.')
            : null}

          {/* Accept / decline */}
          {status === 'ASSIGNED' ? (
            <View style={[styles.rowBetween, { marginTop: s(14) }]}>
              <TouchableOpacity
                disabled={busy}
                onPress={() => respond('DECLINED')}
                style={[styles.outlineBtn, { flex: 1, marginRight: s(8), borderRadius: s(12), paddingVertical: s(14) }]}
                accessibilityRole="button">
                <Text allowFontScaling={false} style={[styles.outlineText, { fontSize: fs(22) }]}>{t('Decline')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={busy}
                onPress={() => respond('ACCEPTED')}
                style={[styles.primaryBtn, { flex: 1, marginLeft: s(8), borderRadius: s(12), paddingVertical: s(14) }]}
                accessibilityRole="button">
                {busy ? <ActivityIndicator color="#FFFFFF" /> : (
                  <Text allowFontScaling={false} style={[styles.primaryText, { fontSize: fs(22) }]}>{t('Accept')}</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : null}

          {/* After accepting: what to do now */}
          {status === 'ACCEPTED' && nextSteps(caseStatus).length
            ? card(
                <>
                  {heading('What to do now')}
                  {nextSteps(caseStatus).map((text, i) => (
                    <View key={text} style={[styles.row, { marginTop: s(10), alignItems: 'flex-start' }]}>
                      <View style={[styles.stepNumber, { width: s(28), height: s(28), borderRadius: s(14) }]}>
                        <Text allowFontScaling={false} style={[styles.stepNumberText, { fontSize: fs(17) }]}>{i + 1}</Text>
                      </View>
                      <Text allowFontScaling={false} style={[styles.bannerBody, { fontSize: fs(20), flex: 1, marginLeft: s(10), marginTop: s(2) }]}>
                        {t(text)}
                      </Text>
                    </View>
                  ))}
                </>,
              )
            : null}

          {/* Quick actions on the case */}
          {onCase
            ? card(
                <>
                  {heading('Quick Actions')}
                  <View style={[styles.grid, { marginTop: s(8) }]}>
                    {[
                    status === 'ACCEPTED' && detail.caseManager?.phone
                      ? action('call', 'Call Case Manager', <PhoneIcon size={s(26)} color={BLUE} />, () => call(detail.caseManager?.phone))
                      : null,
                    status === 'ACCEPTED' && pickupText
                      ? action('map', 'Directions', <PinIcon size={s(26)} color={BLUE} />, () =>
                          open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pickupText)}`),
                        )
                      : null,
                    action('docs', 'Documents', <FileTextIcon size={s(26)} color={BLUE} />, () => navigation.navigate('SharedDocuments', { caseId: a.caseId }), caseReady),
                    action('money', 'Expenses', <WalletIcon size={s(26)} color={BLUE} />, () => navigation.navigate('Expenses', { caseId: a.caseId }), caseReady),
                    action('chat', 'Messages', <MessageIcon size={s(26)} color={BLUE} />, () => navigation.navigate('Messages')),
                    ]
                      .filter((item): item is Action => Boolean(item))
                      .map(renderAction)}
                  </View>
                  {!caseReady ? (
                    <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(17) }]}>{t('Getting the case ready…')}</Text>
                  ) : null}
                </>,
              )
            : null}

          {status === 'ACCEPTED' ? progress() : null}

          {/* Family details: shown as on the staff app's task; coordination itself goes through staff */}
          {(status === 'ASSIGNED' || onCase) && detail.contact
            ? card(
                <>
                  {heading('Family Details')}
                  {contactRow('Family Contact', detail.contact.name, detail.contact.phone)}
                  {detail.contact.relation ? infoRow(<FamilyIcon size={s(22)} color={BLUE} />, 'Relation', t(detail.contact.relation)) : null}
                  {detail.contact.altPhone ? contactRow('Alternate Phone', detail.contact.name, detail.contact.altPhone) : null}
                </>,
              )
            : null}

          {/* Staff contact: everything on the case is confirmed with staff */}
          {status === 'ASSIGNED' || onCase
            ? card(
                <>
                  {heading('Your Staff Contact')}
                  {detail.caseManager
                    ? contactRow('Case Manager', detail.caseManager.name, detail.caseManager.phone, true)
                    : (
                      <Text allowFontScaling={false} style={[styles.bannerBody, { fontSize: fs(19), marginTop: s(6) }]}>
                        {t('A case manager has not been set for this case yet. Use Messages to reach the office team.')}
                      </Text>
                    )}
                  <TouchableOpacity
                    onPress={() => navigation.navigate('Messages')}
                    accessibilityRole="button"
                    style={[styles.row, styles.docRow, { marginTop: s(12), borderRadius: s(12), padding: s(10) }]}>
                    <MessageIcon size={s(24)} color={BLUE} />
                    <Text allowFontScaling={false} style={[styles.value, { fontSize: fs(19), marginLeft: s(10), flex: 1 }]}>
                      {t('Message the office team')}
                    </Text>
                  </TouchableOpacity>
                </>,
              )
            : null}

          {/* Proof and documents */}
          {onCase
            ? card(
                <>
                  {heading('Upload Document')}
                  <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(18), marginBottom: s(10) }]}>
                    {t('Choose what you are uploading, then pick the file.')}
                  </Text>
                  <View style={styles.chipWrap}>
                    {ASSIGNMENT_DOC_TYPES.map(type => {
                      const selected = docType === type;
                      return (
                        <TouchableOpacity
                          key={type}
                          onPress={() => setDocType(type)}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          style={[styles.chip, { borderRadius: s(20), paddingHorizontal: s(12), paddingVertical: s(7), marginRight: s(8), marginBottom: s(8) }, selected && styles.chipSelected]}>
                          <Text allowFontScaling={false} style={[styles.chipText, { fontSize: fs(18) }, selected && styles.chipTextSelected]}>{t(DOC_LABEL[type])}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <TouchableOpacity
                    disabled={busy}
                    onPress={chooseSource}
                    style={[styles.primaryBtn, { borderRadius: s(12), paddingVertical: s(14), marginTop: s(6) }, busy && { opacity: 0.6 }]}
                    accessibilityRole="button">
                    {busy ? <ActivityIndicator color="#FFFFFF" /> : (
                      <Text allowFontScaling={false} style={[styles.primaryText, { fontSize: fs(22) }]}>{t('Choose File')}</Text>
                    )}
                  </TouchableOpacity>

                  {detail.myDocuments?.length ? (
                    <>
                      <Text allowFontScaling={false} style={[styles.value, { fontSize: fs(20), marginTop: s(16) }]}>
                        {t('Your uploads')} ({detail.myDocuments.length})
                      </Text>
                      {detail.myDocuments.map(doc => (
                        <TouchableOpacity
                          key={doc._id}
                          onPress={() => doc.url && open(doc.url)}
                          accessibilityRole="button"
                          style={[styles.row, styles.docRow, { marginTop: s(8), borderRadius: s(12), padding: s(10) }]}>
                          <FileTextIcon size={s(24)} color={BLUE} />
                          <View style={{ flex: 1, marginLeft: s(10) }}>
                            <Text allowFontScaling={false} numberOfLines={1} style={[styles.value, { fontSize: fs(19) }]}>
                              {t(DOC_LABEL[doc.docType as AssignmentDocType] ?? doc.docType)}
                              {doc.isProof ? `  •  ${t('Proof')}` : ''}
                            </Text>
                            <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(16) }]}>{formatDateTime(doc.createdAt)}</Text>
                          </View>
                        </TouchableOpacity>
                      ))}
                    </>
                  ) : null}
                </>,
              )
            : null}

          {/* Timeline */}
          {detail.timeline.length
            ? card(
                <>
                  {heading('Case Timeline')}
                  {detail.timeline.map((item, i) => (
                    <View key={`${item.at}-${i}`} style={{ marginTop: s(10) }}>
                      <Text allowFontScaling={false} style={[styles.value, { fontSize: fs(20) }]}>
                        {t(item.toStatus ? CASE_STATUS_LABEL[item.toStatus] ?? item.toStatus : humanize(item.event))}
                      </Text>
                      {item.note ? <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(18) }]}>{item.note}</Text> : null}
                      <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(17) }]}>{formatDateTime(item.at)}</Text>
                    </View>
                  ))}
                </>,
                { marginBottom: s(24) },
              )
            : <View style={{ height: s(24) }} />}
        </>
      )}
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: '#E1E8F4', backgroundColor: '#FFFFFF' },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: typography.fonts.bold, color: NAVY },
  value: { fontFamily: typography.fonts.semibold, color: NAVY },
  muted: { fontFamily: typography.fonts.medium, color: MUTED },
  badgeText: { fontFamily: typography.fonts.semibold },
  iconDot: { backgroundColor: '#EEF3FC', alignItems: 'center', justifyContent: 'center' },
  pill: { backgroundColor: '#F1F4F9' },
  pillText: { fontFamily: typography.fonts.semibold, color: BLUE },
  banner: { borderWidth: 1 },
  bannerTitle: { fontFamily: typography.fonts.bold },
  bannerBody: { fontFamily: typography.fonts.medium, color: '#3C4F6B' },
  primaryBtn: { backgroundColor: BLUE, alignItems: 'center' },
  primaryText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
  outlineBtn: { borderWidth: 1, borderColor: RED, alignItems: 'center', backgroundColor: '#FFFFFF' },
  outlineText: { fontFamily: typography.fonts.semibold, color: RED },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  action: { width: '32%', alignItems: 'center', backgroundColor: '#F8FAFD', borderWidth: 1, borderColor: '#E1E8F4' },
  actionIcon: { backgroundColor: '#DDE8FA', alignItems: 'center', justifyContent: 'center' },
  actionText: { fontFamily: typography.fonts.semibold, color: NAVY, textAlign: 'center' },
  roundBtn: { alignItems: 'center', justifyContent: 'center' },
  callBtn: { backgroundColor: BLUE },
  waBtn: { backgroundColor: '#E7F6EC' },
  stepDot: { borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  stepLine: { width: 2, marginTop: 2 },
  stepNote: { fontFamily: typography.fonts.semibold },
  stepNumber: { backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' },
  stepNumberText: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  docRow: { backgroundColor: '#F8FAFD', borderWidth: 1, borderColor: '#E1E8F4' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { borderWidth: 1, borderColor: '#D5DFEE', backgroundColor: '#F8FAFD' },
  chipSelected: { backgroundColor: '#DDE8FA', borderColor: BLUE },
  chipText: { fontFamily: typography.fonts.medium, color: MUTED },
  chipTextSelected: { color: BLUE, fontFamily: typography.fonts.semibold },
});
