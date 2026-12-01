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

const DOC_LABEL: Record<AssignmentDocType, string> = {
  DEATH_CERTIFICATE: 'Death Certificate',
  ID_PROOF: 'ID Proof',
  ADDRESS_PROOF: 'Address Proof',
  CREMATION_PROOF: 'Cremation Proof',
  CONSENT_FORM: 'Consent Form',
  BILL: 'Bill',
  OTHER: 'Other',
};

export const AssignmentDetailScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'AssignmentDetail'>>();
  const { params } = useRoute<ScreenRouteProp<'AssignmentDetail'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const [detail, setDetail] = useState<ApiAssignmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [docType, setDocType] = useState<AssignmentDocType>('CREMATION_PROOF');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setDetail(await fetchAssignmentDetail(params.assignmentId));
    } catch (e: any) {
      setError(e?.message || 'Could not load the assignment.');
    } finally {
      setLoading(false);
    }
  }, [params.assignmentId]);

  useEffect(() => {
    load();
  }, [load]);

  const respond = (response: 'ACCEPTED' | 'DECLINED') => {
    const go = async () => {
      setBusy(true);
      try {
        await respondToAssignment(params.assignmentId, response);
        await load();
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
      go();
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

  const call = (phone?: string) => phone && Linking.openURL(`tel:${phone}`);

  const info = (label: string, value?: string, phone?: string) => (
    <View key={label} style={{ marginTop: s(10) }}>
      <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(18) }]}>{t(label)}</Text>
      <View style={styles.rowBetween}>
        <Text allowFontScaling={false} style={[styles.value, { fontSize: fs(22), flex: 1 }]}>{value || '-'}</Text>
        {phone ? (
          <TouchableOpacity onPress={() => call(phone)} accessibilityRole="button" accessibilityLabel={`${t('Call')} ${phone}`}>
            <Text allowFontScaling={false} style={[styles.link, { fontSize: fs(20) }]}>{t('Call')}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );

  const a = detail?.assignment;
  const meta = a ? ASSIGNMENT_STATUS_META[a.status] ?? ASSIGNMENT_STATUS_META.ASSIGNED : null;
  const pickup = detail?.pickup;
  const pickupText = pickup ? [pickup.address, pickup.area, pickup.city, pickup.state, pickup.pincode].filter(Boolean).join(', ') : '';

  return (
    <MainScreenFrame
      hideGreeting
      onBack={() => navigation.goBack()}
      title={t('Assignment Details')}
      subtitle={detail?.case?.caseId ?? ''}
      active="profile">
      {loading ? (
        <ActivityIndicator color={BLUE} style={{ marginTop: s(40) }} />
      ) : error || !detail || !a || !meta ? (
        <View style={{ alignItems: 'center', marginTop: s(30) }}>
          <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(22), textAlign: 'center' }]}>{t(error || 'Not found')}</Text>
          <TouchableOpacity onPress={load} style={[styles.primaryBtn, { marginTop: s(14), borderRadius: s(12), paddingVertical: s(10), paddingHorizontal: s(26) }]}>
            <Text allowFontScaling={false} style={[styles.primaryText, { fontSize: fs(21) }]}>{t('Try Again')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={[styles.card, { borderRadius: s(16), padding: s(16), marginTop: s(8) }]}>
            <View style={styles.rowBetween}>
              <Text allowFontScaling={false} style={[styles.title, { fontSize: fs(26) }]}>{detail.case.caseId}</Text>
              <View style={{ backgroundColor: meta.bg, borderRadius: s(12), paddingHorizontal: s(10), paddingVertical: s(4) }}>
                <Text allowFontScaling={false} style={[styles.badgeText, { color: meta.color, fontSize: fs(17) }]}>{t(meta.label)}</Text>
              </View>
            </View>
            {info('Role', t(ROLE_LABEL[a.role] ?? a.role))}
            {info('Case Status', detail.case.status)}
            {info('Priority', detail.case.priority)}
            {info('Scheduled', formatDateTime(detail.case.scheduledAt))}
            {info('Pickup Address', pickupText)}
            {a.note ? info('Note from office', a.note) : null}
          </View>

          {a.status === 'ASSIGNED' ? (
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

          <View style={[styles.card, { borderRadius: s(16), padding: s(16), marginTop: s(14) }]}>
            <Text allowFontScaling={false} style={[styles.title, { fontSize: fs(23) }]}>{t('Contacts')}</Text>
            {info('Family Contact', detail.contact?.name, detail.contact?.phone)}
            {detail.contact?.altPhone ? info('Alternate Phone', detail.contact.altPhone, detail.contact.altPhone) : null}
            {info('Case Manager', detail.caseManager?.name, detail.caseManager?.phone)}
          </View>

          {a.status === 'ACCEPTED' ? (
            <View style={[styles.card, { borderRadius: s(16), padding: s(16), marginTop: s(14) }]}>
              <Text allowFontScaling={false} style={[styles.title, { fontSize: fs(23), marginBottom: s(10) }]}>{t('Upload Document')}</Text>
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
            </View>
          ) : null}

          {detail.timeline.length ? (
            <View style={[styles.card, { borderRadius: s(16), padding: s(16), marginTop: s(14), marginBottom: s(24) }]}>
              <Text allowFontScaling={false} style={[styles.title, { fontSize: fs(23) }]}>{t('Case Timeline')}</Text>
              {detail.timeline.map((item, i) => (
                <View key={`${item.at}-${i}`} style={{ marginTop: s(10) }}>
                  <Text allowFontScaling={false} style={[styles.value, { fontSize: fs(20) }]}>{item.event}</Text>
                  {item.note ? <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(18) }]}>{item.note}</Text> : null}
                  <Text allowFontScaling={false} style={[styles.muted, { fontSize: fs(17) }]}>{formatDateTime(item.at)}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </>
      )}
    </MainScreenFrame>
  );
};

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: '#E1E8F4', backgroundColor: '#FFFFFF' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: typography.fonts.bold, color: NAVY },
  value: { fontFamily: typography.fonts.semibold, color: NAVY },
  muted: { fontFamily: typography.fonts.medium, color: MUTED },
  link: { fontFamily: typography.fonts.semibold, color: BLUE, marginLeft: 12 },
  badgeText: { fontFamily: typography.fonts.semibold },
  primaryBtn: { backgroundColor: BLUE, alignItems: 'center' },
  primaryText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
  outlineBtn: { borderWidth: 1, borderColor: RED, alignItems: 'center', backgroundColor: '#FFFFFF' },
  outlineText: { fontFamily: typography.fonts.semibold, color: RED },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { borderWidth: 1, borderColor: '#D5DFEE', backgroundColor: '#F8FAFD' },
  chipSelected: { backgroundColor: '#DDE8FA', borderColor: BLUE },
  chipText: { fontFamily: typography.fonts.medium, color: MUTED },
  chipTextSelected: { color: BLUE, fontFamily: typography.fonts.semibold },
});
