import React, { useState } from 'react';
import { ActivityIndicator, Alert, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CommonActions, useNavigation, useRoute } from '@react-navigation/native';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import {
  CameraIcon,
  CheckCircleIcon,
  ClockIcon,
  FileTextIcon,
  GroupIcon,
  PinIcon,
} from '../components/TaskIcons';
import { formatDate, formatTime, getAssignedAt, getCaseLabel } from '../data';
import {
  BLUE,
  Card,
  CardHeader,
  GREEN,
  GREY,
  MediaThumb,
  OutlineButton,
  PhoneButton,
  RowDivider,
  TITLE_NAVY,
} from '../progress/common';
import {
  DownloadIcon,
  GhatIllustration,
  PencilIcon,
  SendIcon,
  ShareIcon,
  TempleIcon,
  TrophyIcon,
  UserIcon,
} from '../progress/ProgressIcons';
import { STEP_SHORT, TaskHeaderCard, TaskScreenShell, useStepLabelSizes } from '../progress/Shell';
import { STEP_INFO } from '../progress/Steps';
import { MediaItem, submissionRoute, useTaskProgress } from '../progress/store';

const MEDIA_KEYS = ['initial', 'transport', 'ritual', 'evidence', 'handover'];
const DOC_KEYS = ['doc_identity', 'doc_medical', 'doc_police', 'ritualDocs', 'docs', 'extra'];

export const TaskSummaryScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'TaskSummary'>>();
  const route = useRoute<ScreenRouteProp<'TaskSummary'>>();
  const { s, fsl: fs } = useDesignScale();
  const sizes = useStepLabelSizes();
  const { t } = useT();
  const p = useTaskProgress(route.params.taskId);
  const { task, state } = p;
  const [submitting, setSubmitting] = useState(false);

  if (!task || !state) {
    return (
      <View style={styles.notFound}>
        <Text allowFontScaling={false} style={[styles.title, { fontSize: fs(24) }]}>
          {t('Task not found')}
        </Text>
        <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button">
          <Text allowFontScaling={false} style={[styles.link, { fontSize: fs(22), marginTop: 10 }]}>
            {t('Go back')}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const goBack = () => navigation.goBack();
  const editStep = (step: number) => navigation.navigate('TaskProgress', { taskId: task.id, step });

  const completedAt = state.completedAt[4] ?? Date.now();
  const photos: MediaItem[] = MEDIA_KEYS.flatMap(key => p.media(key));
  const documents: MediaItem[] = DOC_KEYS.flatMap(key => p.media(key));
  const assignedAt = getAssignedAt(task);

  const reportText = () =>
    [
      `${t('Task Summary')}: ${task.title}`,
      `${t('Case ID')}: ${getCaseLabel(task)}`,
      `${t('Location')}: ${task.location}`,
      `${t('Assigned On')}: ${formatDate(assignedAt)}, ${formatTime(assignedAt)}`,
      `${t('Completed On')}: ${formatDate(completedAt)}, ${formatTime(completedAt)}`,
      `${t('Ghat')}: ${p.field('ghatName')}`,
      `${t('Family Representative')}: ${p.field('familyRep')} (${p.field('relation')}), ${p.field('handoverContact')}`,
      `${t('Photos & Videos')}: ${photos.length}`,
      `${t('Documents')}: ${documents.length}`,
      `${t('Remarks')}: ${p.field('remarks5') || '-'}`,
    ].join('\n');

  const shareReport = () => {
    Share.share({ title: t('{title} report', { title: task.title }), message: reportText() }).catch(() =>
      Alert.alert(t('Unable to share the report')),
    );
  };

  // Shows the result screen directly on top of the Tasks list, so Back never walks through the
  // task details / progress / summary screens again.
  const showResult = (name: 'TaskSubmitted' | 'TaskResubmitted') => {
    navigation.dispatch(state => {
      let tasksIndex = -1;
      state.routes.forEach((route, index) => {
        if (route.name === 'Tasks') tasksIndex = index;
      });
      if (tasksIndex === -1) {
        return CommonActions.navigate(name, { taskId: task.id });
      }
      const routes = [...state.routes.slice(0, tasksIndex + 1), { name, params: { taskId: task.id } }];
      return CommonActions.reset({ ...state, routes, index: routes.length - 1 });
    });
  };

  const submit = async () => {
    if (state.submitted && !state.edited) {
      showResult(submissionRoute(state));
      return;
    }
    if (state.submitted) {
      Alert.alert(t('Resubmit Updates'), t('Send your updates to your manager for review again?'), [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Resubmit'),
          onPress: async () => {
            setSubmitting(true);
            try {
              await p.submit(state.rating, p.field('feedback'), p.field('remarks5'));
              showResult('TaskResubmitted');
            } catch {
              Alert.alert(t('Submission Failed'), t('Please check your connection and try again.'));
            } finally {
              setSubmitting(false);
            }
          },
        },
      ]);
      return;
    }
    Alert.alert(t('Submit for review'), t('Send this task to your manager for approval?'), [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('Submit'),
        onPress: async () => {
          setSubmitting(true);
          try {
            await p.submit(state.rating, p.field('feedback'), p.field('remarks5'));
            showResult('TaskSubmitted');
          } catch {
            Alert.alert(t('Submission Failed'), t('Please check your connection and try again.'));
          } finally {
            setSubmitting(false);
          }
        },
      },
    ]);
  };

  const label = [styles.label, { fontSize: fs(16.5), lineHeight: fs(22) }];
  const value = [styles.value, { fontSize: fs(18.5), lineHeight: fs(24) }];

  const InfoRow: React.FC<{ name: string; text: string; right?: React.ReactNode }> = ({ name, text, right }) => (
    <View style={[styles.infoRow, { paddingVertical: s(5) }]}>
      <Text allowFontScaling={false} style={[label, { width: s(150) }]}>
        {t(name)}
      </Text>
      <Text allowFontScaling={false} style={[value, styles.grow]}>
        {t(text) || '-'}
      </Text>
      {right}
    </View>
  );

  const EditChip: React.FC<{ step: number }> = ({ step }) => (
    <OutlineButton label="Edit" icon={<PencilIcon size={s(18)} />} onPress={() => editStep(step)} style={{ height: s(40) }} />
  );

  const footer = (
    <View>
      <View style={[styles.row, { columnGap: s(10) }]}>
        <OutlineButton
          label="Download Report"
          icon={<DownloadIcon size={s(24)} />}
          onPress={() =>
            Alert.alert(t('Download Report'), t('PDF download will be available once the server is connected. You can share the report now.'))
          }
          style={styles.flexButton}
        />
        <OutlineButton label="Share Report" icon={<ShareIcon size={s(24)} />} onPress={shareReport} style={styles.flexButton} />
      </View>
      <TouchableOpacity
        activeOpacity={submitting ? 1 : 0.85}
        onPress={submitting ? undefined : submit}
        accessibilityRole="button"
        style={[styles.submit, { minHeight: s(64), borderRadius: s(12), marginTop: s(10), paddingVertical: s(6), opacity: submitting ? 0.75 : 1 }]}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <SendIcon size={s(28)} />
        )}
        <View style={{ marginLeft: s(12) }}>
          <Text allowFontScaling={false} style={[styles.submitText, { fontSize: fs(21), lineHeight: fs(26) }]}>
            {submitting ? t('Submitting...') : state.submitted ? (state.edited ? t('Resubmit Updates') : t('View Submission Status')) : t('Submit for Review')}
          </Text>
          <Text allowFontScaling={false} style={[styles.submitSub, { fontSize: fs(16), lineHeight: fs(21) }]}>
            {state.edited ? t('Updates will be sent to Manager again') : t('Task will be sent to Manager for approval')}
          </Text>
        </View>
      </TouchableOpacity>
    </View>
  );

  return (
    <TaskScreenShell title={t('Task Summary')} onBack={goBack} footer={footer}>
      <TaskHeaderCard task={task} completed completedAt={completedAt} />

      {/* All five steps done */}
      <View style={[styles.stepsRow, { marginTop: s(12) }]}>
        {STEP_SHORT.map((name, index) => (
          <TouchableOpacity key={name} activeOpacity={0.7} accessibilityRole="button" onPress={() => editStep(index)} style={styles.stepItem}>
            <View style={[styles.stepCircle, { width: sizes.circle, height: sizes.circle, borderRadius: sizes.circle / 2 }]}>
              <Text allowFontScaling={false} style={[styles.stepNum, { fontSize: sizes.circle * 0.46 }]}>
                {index + 1}
              </Text>
              <View style={[styles.stepTick, { width: s(18), height: s(18), borderRadius: s(9), right: s(-5), top: s(-2) }]}>
                <Text allowFontScaling={false} style={{ color: '#FFFFFF', fontSize: s(12), lineHeight: s(16) }}>
                  {'✓'}
                </Text>
              </View>
            </View>
            <Text allowFontScaling={false} style={[styles.stepName, { fontSize: sizes.name, lineHeight: sizes.name * 1.25, marginTop: s(4) }]}>
              {t(name)}
            </Text>
            <Text allowFontScaling={false} style={[styles.stepDone, { fontSize: sizes.status, lineHeight: sizes.status * 1.25 }]}>
              {t('Completed')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={[styles.banner, { borderRadius: s(12), padding: s(12), marginTop: s(10) }]}>
        <TrophyIcon size={s(40)} />
        <View style={[styles.grow, { marginLeft: s(12) }]}>
          <Text allowFontScaling={false} style={[styles.bannerTitle, { fontSize: fs(25), lineHeight: fs(32) }]}>
            {t('All Steps Completed Successfully')}
          </Text>
          <Text allowFontScaling={false} style={[styles.bannerSub, { fontSize: fs(17.5), lineHeight: fs(23) }]}>
            {t('All rituals performed as per protocol. Evidence and documents have been uploaded.')}
          </Text>
        </View>
        <View style={[styles.readyPill, { minHeight: s(34), borderRadius: s(17), paddingHorizontal: s(12), paddingVertical: s(3), marginLeft: s(8) }]}>
          <Text allowFontScaling={false} style={[styles.readyText, { fontSize: fs(17.5) }]}>
            {t('Ready for Review')}
          </Text>
        </View>
      </View>

      <Card>
        <CardHeader icon={<FileTextIcon size={s(32)} color={BLUE} />} title="Task Information" right={<EditChip step={0} />} />
        <View style={{ marginTop: s(6) }}>
          <InfoRow name="Case ID / Body No." text={getCaseLabel(task)} />
          <InfoRow name="Task Type" text="Cremation Process" />
          <InfoRow name="Location" text={task.location} />
          <InfoRow name="Assigned On" text={`${formatDate(assignedAt)}, ${formatTime(assignedAt)}`} />
          <InfoRow name="Completed On" text={`${formatDate(completedAt)}, ${formatTime(completedAt)}`} />
        </View>
      </Card>

      <Card>
        <CardHeader icon={<GroupIcon size={s(32)} color={BLUE} />} title="Family Details" right={<EditChip step={4} />} />
        <View style={{ marginTop: s(6) }}>
          <InfoRow name="Family Representative" text={p.field('handoverTo')} />
          <InfoRow name="Contact No." text={p.field('handoverContact')} right={<PhoneButton number={p.field('handoverContact')} />} />
          <InfoRow name="Relation" text={p.field('relation')} />
          <InfoRow name="Address" text={task.location} />
        </View>
      </Card>

      <Card>
        <CardHeader icon={<UserIcon size={s(32)} color={BLUE} />} title="Deceased Details" right={<EditChip step={0} />} />
        <View style={{ marginTop: s(6) }}>
          <InfoRow name="Name" text="Not Available" />
          <InfoRow name="Gender" text={p.field('gender')} />
          <InfoRow name="Approx. Age" text={p.field('approxAge')} />
        </View>
      </Card>

      <Card>
        <CardHeader
          icon={<TempleIcon size={s(32)} color={BLUE} />}
          title="Cremation Ghat Details"
          right={<EditChip step={2} />}
        />
        <View style={[styles.row, { marginTop: s(10), alignItems: 'flex-start' }]}>
          <View style={{ borderRadius: s(8), overflow: 'hidden' }}>
            <GhatIllustration width={s(130)} height={s(96)} />
          </View>
          <View style={[styles.grow, { marginLeft: s(12) }]}>
            <Text allowFontScaling={false} style={label}>
              {t('Ghat Name')}
            </Text>
            <Text allowFontScaling={false} style={value}>
              {p.field('ghatName')}
            </Text>
            <Text allowFontScaling={false} style={[label, { marginTop: s(4) }]}>
              {t('Location')}
            </Text>
            <Text allowFontScaling={false} style={value}>
              {p.field('ghatLocation')}
            </Text>
            <View style={[styles.row, { marginTop: s(4) }]}>
              <View style={styles.grow}>
                <Text allowFontScaling={false} style={label}>
                  {t('Contact No.')}
                </Text>
                <Text allowFontScaling={false} style={value}>
                  {p.field('ghatContact')}
                </Text>
              </View>
              <PhoneButton number={p.field('ghatContact')} />
            </View>
          </View>
        </View>
      </Card>

      <Card>
        <CardHeader icon={<ClockIcon size={s(32)} color={BLUE} />} title="Service Timeline" />
        <View style={[styles.timeline, { marginTop: s(10) }]}>
          {STEP_INFO.map((step, index) => {
            const at = state.completedAt[index] ?? completedAt;
            return (
              <TouchableOpacity key={step.title} activeOpacity={0.7} accessibilityRole="button" onPress={() => editStep(index)} style={styles.timelineItem}>
                <CheckCircleIcon size={s(30)} color={GREEN} />
                <Text allowFontScaling={false} style={[styles.tlStep, { fontSize: fs(17), lineHeight: fs(22), marginTop: s(4) }]}>
                  {t('Step {n}', { n: index + 1 })}
                </Text>
                <Text allowFontScaling={false} style={[styles.tlName, { fontSize: fs(16), lineHeight: fs(21) }]}>
                  {t(STEP_SHORT[index])}
                </Text>
                <Text allowFontScaling={false} style={[styles.tlDate, { fontSize: fs(15.5), lineHeight: fs(20), marginTop: s(2) }]}>
                  {formatDate(at)}
                </Text>
                <Text allowFontScaling={false} style={[styles.tlDate, { fontSize: fs(15.5), lineHeight: fs(20) }]}>
                  {formatTime(at)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Card>

      <Card>
        <CardHeader icon={<CameraIcon size={s(32)} color={BLUE} />} title={`${t('Photos & Videos')} (${photos.length})`} right={<EditChip step={3} />} />
        {photos.length === 0 ? (
          <Text allowFontScaling={false} style={[styles.label, { fontSize: fs(16.5), marginTop: s(8) }]}>
            {t('No photos or videos were uploaded.')}
          </Text>
        ) : (
          <View style={[styles.row, styles.wrap, { marginTop: s(10), columnGap: s(8), rowGap: s(8) }]}>
            {photos.slice(0, 5).map(item => (
              <MediaThumb key={item.id} item={item} size={s(96)} radius={s(8)} />
            ))}
            {photos.length > 5 ? (
              <View style={[styles.moreTile, { width: s(96), height: s(96), borderRadius: s(8) }]}>
                <Text allowFontScaling={false} style={[styles.moreText, { fontSize: fs(17), lineHeight: fs(22) }]}>
                  {t('+{n} more', { n: photos.length - 5 })}
                </Text>
              </View>
            ) : null}
          </View>
        )}
      </Card>

      <Card>
        <CardHeader icon={<FileTextIcon size={s(32)} color={BLUE} />} title={`${t('Documents')} (${documents.length})`} right={<EditChip step={3} />} />
        {documents.length === 0 ? (
          <Text allowFontScaling={false} style={[styles.label, { fontSize: fs(16.5), marginTop: s(8) }]}>
            {t('No documents were uploaded.')}
          </Text>
        ) : (
          <View style={{ marginTop: s(6) }}>
            {documents.map((item, index) => (
              <View key={item.id}>
                {index > 0 && <RowDivider />}
                <View style={[styles.row, { paddingVertical: s(8) }]}>
                  <MediaThumb item={item} size={s(36)} radius={s(6)} />
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    ellipsizeMode="middle"
                    style={[value, styles.grow, { marginLeft: s(10) }]}
                  >
                    {item.name}
                  </Text>
                  <CheckCircleIcon size={s(26)} color={GREEN} />
                </View>
              </View>
            ))}
          </View>
        )}
      </Card>

      <Card>
        <CardHeader icon={<FileTextIcon size={s(32)} color={BLUE} />} title="Final Remarks" right={<EditChip step={4} />} />
        <View style={[styles.remarks, { borderRadius: s(8), padding: s(12), marginTop: s(10) }]}>
          <Text allowFontScaling={false} style={[value, { fontFamily: typography.fonts.regular }]}>
            {p.field('remarks5') || t('No final remarks added.')}
          </Text>
        </View>
      </Card>

      <View style={[styles.note, { borderRadius: s(10), padding: s(12), marginTop: s(12) }]}>
        <PinIcon size={s(22)} color={BLUE} />
        <Text allowFontScaling={false} style={[styles.noteText, { fontSize: fs(17), lineHeight: fs(23), marginLeft: s(8) }]}>
          {t('After submission, this task will be reviewed by your manager. Once approved, it will be marked as Closed.')}
        </Text>
      </View>
    </TaskScreenShell>
  );
};

const styles = StyleSheet.create({
  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FAF5EE' },
  title: { fontFamily: typography.fonts.bold, color: TITLE_NAVY },
  link: { fontFamily: typography.fonts.medium, color: BLUE },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  grow: { flex: 1, minWidth: 0 },
  flexButton: { flex: 1 },
  label: { fontFamily: typography.fonts.regular, color: GREY },
  value: { fontFamily: typography.fonts.medium, color: TITLE_NAVY },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  stepsRow: { flexDirection: 'row' },
  stepItem: { flex: 1, alignItems: 'center' },
  stepCircle: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#14407F' },
  stepNum: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  stepTick: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GREEN,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  stepName: { fontFamily: typography.fonts.medium, color: TITLE_NAVY, textAlign: 'center' },
  stepDone: { fontFamily: typography.fonts.medium, color: GREEN, textAlign: 'center' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E6F6EC',
    borderWidth: 1,
    borderColor: '#BFE3CB',
  },
  bannerTitle: { fontFamily: typography.fonts.bold, color: '#14532D' },
  bannerSub: { fontFamily: typography.fonts.regular, color: '#2F6B49' },
  readyPill: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#CDEBD8' },
  readyText: { fontFamily: typography.fonts.medium, color: GREEN },
  timeline: { flexDirection: 'row' },
  timelineItem: { flex: 1, alignItems: 'center' },
  tlStep: { fontFamily: typography.fonts.medium, color: TITLE_NAVY, textAlign: 'center' },
  tlName: { fontFamily: typography.fonts.regular, color: TITLE_NAVY, textAlign: 'center' },
  tlDate: { fontFamily: typography.fonts.regular, color: GREY, textAlign: 'center' },
  moreTile: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#EEF4FC', borderWidth: 1.2, borderStyle: 'dashed', borderColor: '#9FB5D6' },
  moreText: { fontFamily: typography.fonts.medium, color: BLUE, textAlign: 'center' },
  remarks: { backgroundColor: '#F1F5FB', borderWidth: 1, borderColor: '#E1E9F4' },
  note: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EEF4FC' },
  noteText: { flex: 1, fontFamily: typography.fonts.regular, color: '#33507A' },
  submit: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: TITLE_NAVY },
  submitText: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  submitSub: { fontFamily: typography.fonts.regular, color: '#C9D8F0' },
});
