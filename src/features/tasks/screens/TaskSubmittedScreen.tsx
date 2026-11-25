import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Polyline, Stop } from 'react-native-svg';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { CalendarIcon, ClockIcon, FileTextIcon, GroupIcon, ImageIcon, PinIcon, TaskKindIcon } from '../components/TaskIcons';
import { formatDate, formatTime, getCaseLabel, KIND_META } from '../data';
import { BLUE, GREEN, GREY, OutlineButton, TITLE_NAVY } from '../progress/common';
import { BellIcon, FlameIcon, HandshakeIcon, ReviewIllustration, TruckIcon, UserIcon } from '../progress/ProgressIcons';
import { TaskScreenShell, useStepLabelSizes } from '../progress/Shell';
import { useTaskProgress } from '../progress/store';

const STEP_NAMES = ['Preparation', 'Transport', 'Cremation', 'Evidence', 'Handover'];

const StepIcon: React.FC<{ index: number; size: number }> = ({ index, size }) => {
  switch (index) {
    case 0:
      return <FileTextIcon size={size} color={GREEN} />;
    case 1:
      return <TruckIcon size={size} color={GREEN} />;
    case 2:
      return <FlameIcon size={size} color={GREEN} />;
    case 3:
      return <ImageIcon size={size} color={GREEN} />;
    default:
      return <HandshakeIcon size={size} color={GREEN} />;
  }
};

/** Big green tick on soft petals. */
const SuccessBadge: React.FC<{ size: number }> = ({ size }) => (
  <Svg width={size * 1.7} height={size} viewBox="0 0 170 100">
    <Defs>
      <LinearGradient id="submitGreen" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#3FB36C" />
        <Stop offset="1" stopColor="#1B8F4A" />
      </LinearGradient>
    </Defs>
    <Ellipse cx="42" cy="62" rx="40" ry="14" fill="#FBF1E2" transform="rotate(-16 42 62)" />
    <Ellipse cx="128" cy="62" rx="40" ry="14" fill="#FBF1E2" transform="rotate(16 128 62)" />
    <Ellipse cx="62" cy="50" rx="34" ry="12" fill="#FDF6EB" transform="rotate(-34 62 50)" />
    <Ellipse cx="108" cy="50" rx="34" ry="12" fill="#FDF6EB" transform="rotate(34 108 50)" />
    <Circle cx="85" cy="48" r="46" fill="#E2F3E8" />
    <Circle cx="85" cy="48" r="35" fill="url(#submitGreen)" />
    <Polyline points="68 49 80 61 103 36" stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </Svg>
);

const NEXT_STEPS = [
  'Manager will review your updated information.',
  'You will receive a notification once the review is completed.',
  'If everything is correct, the task will be closed.',
  'If any further changes are required, you will be notified with comments.',
];

/** Confirmation after submitting; `resubmitted` is the one shown after edits were sent again. */
const SubmissionResult: React.FC<{ resubmitted?: boolean }> = ({ resubmitted = false }) => {
  const navigation = useNavigation<NavigationProp<'TaskSubmitted'>>();
  const route = useRoute<ScreenRouteProp<'TaskSubmitted'>>();
  const { s, fsl: fs, width } = useDesignScale();
  const sizes = useStepLabelSizes();
  const { t } = useT();
  const p = useTaskProgress(route.params.taskId);
  const { task, state } = p;

  if (!task || !state) {
    return (
      <View style={styles.notFound}>
        <Text allowFontScaling={false} style={[styles.title, { fontSize: fs(22) }]}>
          {t('Task not found')}
        </Text>
      </View>
    );
  }

  const goTasks = () => navigation.popTo('Tasks');
  const submittedAt = (resubmitted ? state.resubmittedAt : state.submittedAt) ?? Date.now();
  const kind = KIND_META[task.kind];
  const stacked = width < 520;
  const narrow = width < 460;

  const footer = (
    <View style={[styles.row, { columnGap: s(12) }]}>
      <OutlineButton
        label={t('View Submitted Report')}
        icon={<FileTextIcon size={s(26)} color={BLUE} />}
        onPress={() => navigation.navigate('TaskSummary', { taskId: task.id })}
        style={[styles.footerButton, { minHeight: s(60), borderRadius: s(12) }]}
      />
      <TouchableOpacity activeOpacity={0.85} onPress={goTasks} accessibilityRole="button" style={[styles.primary, { minHeight: s(60), borderRadius: s(12), paddingHorizontal: s(8) }]}>
        <HomeGlyph size={s(26)} />
        <Text allowFontScaling={false} style={[styles.primaryText, { fontSize: fs(20), marginLeft: s(8) }]}>
          {t('Go to My Tasks')}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const infoTiles = [
    {
      icon: <UserIcon size={s(30)} color={BLUE} />,
      label: t('Under Review By'),
      value: t('Central Office Manager'),
    },
    {
      icon: <ClockIcon size={s(30)} color={BLUE} />,
      label: t('Expected Review'),
      value: t('Within 24 Hours'),
    },
    {
      icon: <BellIcon size={s(30)} color={BLUE} />,
      label: t('You Will Be Notified'),
      value: t('Through App Notification'),
    },
  ];

  return (
    <TaskScreenShell title={resubmitted ? t('Updates Submitted') : t('Task Submitted')} subtitle={resubmitted ? t('Resubmission Confirmation') : undefined} onBack={goTasks} footer={footer}>
      <View style={[styles.center, { marginTop: s(14) }]}>
        <SuccessBadge size={s(150)} />
        <Text allowFontScaling={false} style={[styles.heading, { fontSize: fs(30), lineHeight: fs(37), marginTop: s(8) }]}>
          {resubmitted ? t('Updates Submitted Successfully') : t('Task Submitted Successfully')}
        </Text>
        <Text allowFontScaling={false} style={[styles.sub, { fontSize: fs(19), lineHeight: fs(26), marginTop: s(6) }]}>
          {resubmitted
            ? t('Your updated photos, videos and documents have been submitted for manager review.')
            : t('Your {name} has been submitted for manager review.', {
                name: task.title.toLowerCase(),
              })}
        </Text>
        {!resubmitted && (
          <Text allowFontScaling={false} style={[styles.sub, { fontSize: fs(18), lineHeight: fs(25) }]}>
            {t('You will be notified once the review is completed.')}
          </Text>
        )}
      </View>

      {resubmitted && (
        <View style={[styles.statusCard, resubmitted && styles.statusCardGreen, { borderRadius: s(12), padding: s(14), marginTop: s(12) }]}>
          <View style={[styles.clockCircle, resubmitted && styles.clockCircleGreen, { width: s(64), height: s(64), borderRadius: s(32) }]}>
            <ClockIcon size={s(36)} color={GREEN} />
          </View>
          <View style={[styles.grow, { marginLeft: s(12) }]}>
            <Text allowFontScaling={false} style={[styles.small, { fontSize: fs(17), lineHeight: fs(22), color: TITLE_NAVY }]}>
              {resubmitted ? t('Task Status') : t('Current Status')}
            </Text>
            <View
              style={[
                styles.statusPill,
                styles.statusPillGreen,
                {
                  borderRadius: s(18),
                  paddingHorizontal: s(14),
                  paddingVertical: s(3),
                  marginVertical: s(4),
                },
              ]}
            >
              <Text allowFontScaling={false} style={[styles.statusText, { color: TITLE_NAVY, fontSize: fs(23), lineHeight: fs(29) }]}>
                {resubmitted ? t('Resubmitted for Review') : t('Submitted for Review')}
              </Text>
            </View>
            <Text allowFontScaling={false} style={[styles.sub, { fontSize: fs(17.5), lineHeight: fs(24), textAlign: 'left' }]}>
              {resubmitted
                ? t('Your task has been sent to the manager again for verification. You will be notified once the review is completed.')
                : t('Task has been sent to your manager for verification. You will receive a notification once the review is completed.')}
            </Text>
          </View>
          <ReviewIllustration width={s(86)} height={s(80)} />
        </View>
      )}
      <View
        style={[
          styles.taskCard,
          resubmitted && styles.taskCardWhite,
          narrow && styles.wrap,
          {
            borderRadius: s(12),
            padding: s(12),
            marginTop: resubmitted ? s(12) : s(16),
          },
        ]}
      >
        <View
          style={[
            styles.kindCircle,
            {
              width: s(68),
              height: s(68),
              borderRadius: s(34),
              backgroundColor: kind.background,
            },
          ]}
        >
          <TaskKindIcon kind={task.kind} size={s(40)} color={kind.color} />
        </View>
        <View style={[styles.grow, { marginLeft: s(12) }]}>
          <Text allowFontScaling={false} style={[styles.taskTitle, { fontSize: fs(26), lineHeight: fs(32) }]}>
            {task.title}
          </Text>
          {resubmitted && (
            <Text allowFontScaling={false} style={[styles.caseId, styles.caseIdBlue, { fontSize: fs(19), lineHeight: fs(25) }]}>
              {t('Case ID')}: {getCaseLabel(task)}
            </Text>
          )}
          <View style={[styles.row, { marginTop: s(2) }]}>
            <PinIcon size={s(22)} color={BLUE} />
            <Text allowFontScaling={false} style={[styles.location, { fontSize: fs(19), lineHeight: fs(25), marginLeft: s(5) }]}>
              {task.location}
            </Text>
          </View>
          {resubmitted && (
            <View style={[styles.row, styles.wrap, { marginTop: s(4), columnGap: s(12) }]}>
              <View style={styles.row}>
                <UserIcon size={s(22)} color={TITLE_NAVY} />
                <Text allowFontScaling={false} style={[styles.location, { fontSize: fs(17), lineHeight: fs(23), marginLeft: s(5) }]}>
                  {p.field('familyRep')}
                </Text>
              </View>
              <View style={styles.row}>
                <GroupIcon size={s(22)} color={TITLE_NAVY} />
                <Text allowFontScaling={false} style={[styles.location, { fontSize: fs(17), lineHeight: fs(23), marginLeft: s(5) }]}>
                  {p.field('relation')}
                </Text>
              </View>
              <View style={styles.row}>
                <CalendarIcon size={s(22)} color={TITLE_NAVY} />
                <Text allowFontScaling={false} style={[styles.location, { fontSize: fs(17), lineHeight: fs(23), marginLeft: s(5) }]}>
                  {formatDate(task.dueAt)}
                </Text>
              </View>
            </View>
          )}
        </View>
        <View style={[styles.vDivider, narrow ? styles.hidden : { marginHorizontal: s(10) }]} />
        <View style={narrow ? styles.dueNarrow : { width: s(250) }}>
          {!resubmitted && (
            <Text allowFontScaling={false} style={[styles.caseId, { fontSize: fs(19), lineHeight: fs(25) }]}>
              {t('Case ID')}: {getCaseLabel(task)}
            </Text>
          )}
          <View style={[styles.row, { marginTop: s(6) }]}>
            <CalendarIcon size={s(28)} color={TITLE_NAVY} />
            <View style={[styles.grow, { marginLeft: s(6) }]}>
              <Text allowFontScaling={false} style={[styles.small, { fontSize: fs(16.5), lineHeight: fs(22) }]}>
                {resubmitted ? t('Resubmitted On') : t('Submitted On')}
              </Text>
              <Text allowFontScaling={false} style={[styles.dateValue, { fontSize: fs(18), lineHeight: fs(24) }]}>
                {formatDate(submittedAt)}, {formatTime(submittedAt)}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={[styles.stepsCard, { borderRadius: s(12), padding: s(12), marginTop: s(12) }]}>
        {resubmitted && (
          <View style={[styles.row, { marginBottom: s(8) }]}>
            <View style={[styles.tick, styles.headTick, { width: s(30), height: s(30), borderRadius: s(15) }]}>
              <Svg width={s(18)} height={s(18)} viewBox="0 0 24 24" fill="none">
                <Polyline points="5 12.5 10 17.5 19 7" stroke="#FFFFFF" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
            <Text allowFontScaling={false} style={[styles.stepsHeading, { fontSize: fs(22), marginLeft: s(10) }]}>
              {t('Completed Steps')}
              <Text style={styles.stepsHeadingSub}>{`  (${t('All Updated')})`}</Text>
            </Text>
          </View>
        )}
        <View style={styles.row}>
          {STEP_NAMES.map((name, index) => (
            <View key={name} style={styles.stepCell}>
              {index > 0 && (
                <View
                  style={[
                    styles.line,
                    {
                      top: Math.min(s(64), sizes.column * 0.8) / 2 - 1,
                      left: 0,
                      right: '50%',
                      height: s(3),
                    },
                  ]}
                />
              )}
              {index < STEP_NAMES.length - 1 && (
                <View
                  style={[
                    styles.line,
                    {
                      top: Math.min(s(64), sizes.column * 0.8) / 2 - 1,
                      left: '50%',
                      right: 0,
                      height: s(3),
                    },
                  ]}
                />
              )}
              <View
                style={[
                  styles.stepCircle,
                  {
                    width: Math.min(s(64), sizes.column * 0.8),
                    height: Math.min(s(64), sizes.column * 0.8),
                    borderRadius: Math.min(s(64), sizes.column * 0.8) / 2,
                  },
                ]}
              >
                <StepIcon index={index} size={s(32)} />
                <View
                  style={[
                    styles.tick,
                    {
                      width: s(22),
                      height: s(22),
                      borderRadius: s(11),
                      right: s(-4),
                      top: s(-2),
                    },
                  ]}
                >
                  <Svg width={s(14)} height={s(14)} viewBox="0 0 24 24" fill="none">
                    <Polyline points="5 12.5 10 17.5 19 7" stroke="#FFFFFF" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </View>
              </View>
              <Text
                allowFontScaling={false}
                style={[
                  styles.stepName,
                  {
                    fontSize: sizes.name,
                    lineHeight: sizes.name * 1.25,
                    marginTop: s(6),
                  },
                ]}
              >
                {`${index + 1}. ${t(name)}`}
              </Text>
              <Text allowFontScaling={false} style={[styles.stepDone, { fontSize: sizes.status, lineHeight: sizes.status * 1.25 }]}>
                {t('Completed')}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {!resubmitted && (
        <View style={[styles.statusCard, { borderRadius: s(12), padding: s(14), marginTop: s(12) }]}>
          <View style={[styles.clockCircle, { width: s(64), height: s(64), borderRadius: s(32) }]}>
            <ClockIcon size={s(36)} color="#14407F" />
          </View>
          <View style={[styles.grow, { marginLeft: s(12) }]}>
            <Text allowFontScaling={false} style={[styles.small, { fontSize: fs(17), lineHeight: fs(22), color: TITLE_NAVY }]}>
              {resubmitted ? t('Task Status') : t('Current Status')}
            </Text>
            <View
              style={[
                styles.statusPill,
                {
                  borderRadius: s(18),
                  paddingHorizontal: s(14),
                  paddingVertical: s(3),
                  marginVertical: s(4),
                },
              ]}
            >
              <Text allowFontScaling={false} style={[styles.statusText, { fontSize: fs(23), lineHeight: fs(29) }]}>
                {resubmitted ? t('Resubmitted for Review') : t('Submitted for Review')}
              </Text>
            </View>
            <Text allowFontScaling={false} style={[styles.sub, { fontSize: fs(17.5), lineHeight: fs(24), textAlign: 'left' }]}>
              {resubmitted
                ? t('Your task has been sent to the manager again for verification. You will be notified once the review is completed.')
                : t('Task has been sent to your manager for verification. You will receive a notification once the review is completed.')}
            </Text>
          </View>
          {!stacked ? <ReviewIllustration width={s(110)} height={s(100)} /> : null}
        </View>
      )}
      <View
        style={[
          styles.row,
          !resubmitted && styles.wrap,
          {
            marginTop: s(12),
            columnGap: resubmitted ? s(6) : s(10),
            rowGap: s(10),
          },
        ]}
      >
        {infoTiles.map(tile => (
          <View
            key={tile.label}
            style={[styles.tile, stacked && !resubmitted ? styles.tileFull : styles.tileThird, resubmitted && styles.tileCompact, { borderRadius: s(12), padding: resubmitted ? s(8) : s(12) }]}
          >
            <View
              style={[
                styles.tileIcon,
                {
                  width: resubmitted ? s(40) : s(52),
                  height: resubmitted ? s(40) : s(52),
                  borderRadius: s(26),
                },
              ]}
            >
              {tile.icon}
            </View>
            <View style={[styles.grow, { marginLeft: resubmitted ? s(6) : s(10) }]}>
              <Text
                allowFontScaling={false}
                style={[
                  styles.small,
                  {
                    fontSize: resubmitted ? fs(14) : fs(16.5),
                    lineHeight: resubmitted ? fs(18) : fs(22),
                  },
                ]}
              >
                {tile.label}
              </Text>
              <Text
                allowFontScaling={false}
                style={[
                  styles.tileValue,
                  {
                    fontSize: resubmitted ? fs(15) : fs(18),
                    lineHeight: resubmitted ? fs(20) : fs(24),
                  },
                ]}
              >
                {tile.value}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {resubmitted && (
        <View style={[styles.nextCard, { borderRadius: s(12), padding: s(14), marginTop: s(12) }]}>
          <View style={styles.row}>
            <View style={[styles.infoBadge, { width: s(30), height: s(30), borderRadius: s(15) }]}>
              <Text allowFontScaling={false} style={[styles.infoBadgeText, { fontSize: fs(19) }]}>
                i
              </Text>
            </View>
            <Text allowFontScaling={false} style={[styles.nextHeading, { fontSize: fs(22), marginLeft: s(10) }]}>
              {t('What Happens Next?')}
            </Text>
          </View>
          {NEXT_STEPS.map(line => (
            <View key={line} style={[styles.row, styles.bulletRow, { marginTop: s(4) }]}>
              <Text allowFontScaling={false} style={[styles.bullet, { fontSize: fs(18), lineHeight: fs(24) }]}>
                {'•'}
              </Text>
              <Text allowFontScaling={false} style={[styles.bulletText, { fontSize: fs(17.5), lineHeight: fs(24), marginLeft: s(8) }]}>
                {t(line)}
              </Text>
            </View>
          ))}
        </View>
      )}
    </TaskScreenShell>
  );
};

export const TaskSubmittedScreen: React.FC = () => <SubmissionResult />;

export const TaskResubmittedScreen: React.FC = () => <SubmissionResult resubmitted />;

const HomeGlyph: React.FC<{ size: number }> = ({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polyline points="3 11 12 3 21 11" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Polyline points="5 10 5 21 19 21 19 10" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Polyline points="10 21 10 14 14 14 14 21" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const styles = StyleSheet.create({
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF5EE',
  },
  title: { fontFamily: typography.fonts.bold, color: TITLE_NAVY },
  center: { alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  hidden: { display: 'none' },
  dueNarrow: { width: '100%', marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1, minWidth: 0 },
  heading: {
    fontFamily: typography.fonts.bold,
    color: '#14407F',
    textAlign: 'center',
  },
  sub: {
    fontFamily: typography.fonts.regular,
    color: '#33507A',
    textAlign: 'center',
  },
  footerButton: { flex: 1 },
  primary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: TITLE_NAVY,
  },
  primaryText: {
    flexShrink: 1,
    fontFamily: typography.fonts.medium,
    color: '#FFFFFF',
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7EA',
    borderWidth: 1,
    borderColor: '#F2E0B2',
  },
  kindCircle: { alignItems: 'center', justifyContent: 'center' },
  taskTitle: { fontFamily: typography.fonts.bold, color: TITLE_NAVY },
  location: {
    flexShrink: 1,
    fontFamily: typography.fonts.regular,
    color: TITLE_NAVY,
  },
  vDivider: { alignSelf: 'stretch', width: 1, backgroundColor: '#E8D9B8' },
  caseIdBlue: { color: '#1F4FD8' },
  caseId: { fontFamily: typography.fonts.bold, color: '#C0392B' },
  headTick: { position: 'relative', right: 0, top: 0 },
  stepsHeading: { fontFamily: typography.fonts.bold, color: TITLE_NAVY },
  stepsHeadingSub: { fontFamily: typography.fonts.regular, fontSize: 15 },
  nextCard: {
    backgroundColor: '#FFF7EA',
    borderWidth: 1,
    borderColor: '#F2E0B2',
  },
  infoBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#B8760A',
  },
  infoBadgeText: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  nextHeading: { fontFamily: typography.fonts.bold, color: TITLE_NAVY },
  bulletRow: { alignItems: 'flex-start' },
  bullet: { fontFamily: typography.fonts.bold, color: TITLE_NAVY },
  bulletText: {
    flex: 1,
    fontFamily: typography.fonts.regular,
    color: TITLE_NAVY,
  },
  small: { fontFamily: typography.fonts.regular, color: GREY },
  dateValue: { fontFamily: typography.fonts.medium, color: TITLE_NAVY },
  stepsCard: {
    backgroundColor: '#F1FAF4',
    borderWidth: 1,
    borderColor: '#CFE9D8',
  },
  stepCell: { flex: 1, alignItems: 'center' },
  line: { position: 'absolute', backgroundColor: '#2E9D5B' },
  stepCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E6F6EC',
    borderWidth: 1.5,
    borderColor: '#BFE3CB',
  },
  tick: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GREEN,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  stepName: {
    fontFamily: typography.fonts.medium,
    color: TITLE_NAVY,
    textAlign: 'center',
  },
  stepDone: {
    fontFamily: typography.fonts.medium,
    color: GREEN,
    textAlign: 'center',
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF4FC',
    borderWidth: 1,
    borderColor: '#DCE7F6',
  },
  clockCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DCE9F8',
  },
  statusPill: { alignSelf: 'flex-start', backgroundColor: '#DCE9F8' },
  statusText: { fontFamily: typography.fonts.bold, color: '#14407F' },
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4EAF3',
  },
  tileFull: { width: '100%' },
  statusCardGreen: { backgroundColor: '#EAF7EF', borderColor: '#CFE9D8' },
  clockCircleGreen: { backgroundColor: '#DDF1E2' },
  statusPillGreen: { backgroundColor: '#DDF1E2' },
  taskCardWhite: { backgroundColor: '#FFFFFF', borderColor: '#E4EAF3' },
  tileCompact: { flexBasis: 0, minWidth: 0, backgroundColor: '#F1F6FD' },
  tileThird: { flexGrow: 1, flexBasis: '30%' },
  tileIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF4FC',
  },
  tileValue: { fontFamily: typography.fonts.medium, color: TITLE_NAVY },
});
