import React, { useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScenicBackground } from '../../../components/brand';
import { TabBrandLockup } from '../../../components/layout/TabBrandLockup';
import { HeaderTitle } from '../../../components/layout/HeaderTitle';
import { HeaderGlow } from '../../../components/layout/HeaderGlow';
import {
  BottomTabBar,
  useTabBarHeight,
} from '../../../components/navigation/BottomTabBar';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import {
  deriveTaskStatus,
  progressPercent,
  submissionRoute,
  useTaskProgress,
} from '../progress/store';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import {
  CalendarIcon,
  CameraIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  FileTextIcon,
  GroupIcon,
  HourglassIcon,
  ImageIcon,
  MessageIcon,
  PinIcon,
  RefreshIcon,
  StatusIcon,
  TaskKindIcon,
  TrashIcon,
  VideoIcon,
} from '../components/TaskIcons';
import { SheetOption, UploadSheet } from '../components/UploadSheet';
import {
  getAssignedBy,
  getCaseLabel,
  buildSteps,
  DEFAULT_EVIDENCE,
  EvidenceKind,
  formatDate,
  formatTime,
  formatTimeGap,
  getAssignedAt,
  KIND_META,
  PRIORITY_META,
  STATUS_META,
  STEP_META,
  TaskStep,
} from '../data';
import { pickEvidence, UploadSource } from '../uploads';

const NAVY = '#082855';
const TITLE_NAVY = '#0B2A5B';
const BLUE = '#1E56A0';
const GREY = '#5B6B84';
const GREEN = '#1B7F3B';
const GOLD = '#B8761F';
const TILE_BLUE = '#EEF4FC';

type SheetState = { type: 'types' } | { type: 'source'; index: number };

const GUIDELINE_PARTS = [
  'Photos: clear, well-lit pictures of the site, before and after the work.',
  'Video: a short clip (up to 30 seconds) showing the work being done.',
  'Documents: authority letters, receipts or any paper related to this task.',
  'Live Location: capture it while you are at the site, with GPS switched on.',
];

const CheckIcon: React.FC<{ size: number; color: string }> = ({
  size,
  color,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polyline
      points="4.5 12.5 10 18 19.5 6.5"
      stroke={color}
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const EvidenceIcon: React.FC<{ kind: EvidenceKind; size: number }> = ({
  kind,
  size,
}) => {
  switch (kind) {
    case 'photo':
      return <CameraIcon size={size} color={BLUE} />;
    case 'video':
      return <VideoIcon size={size} color={BLUE} />;
    case 'document':
      return <FileTextIcon size={size} color={BLUE} />;
    case 'location':
      return <PinIcon size={size} color={BLUE} />;
  }
};

/** Which upload bucket (see progress/store) each kind of evidence added from this screen goes to. */
const EVIDENCE_BUCKET: Record<EvidenceKind, string> = {
  photo: 'evidence',
  video: 'evidence',
  document: 'docs',
  location: 'location',
};

export const TaskDetailsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'TaskDetails'>>();
  const route = useRoute<ScreenRouteProp<'TaskDetails'>>();
  const { s, fsl: fs, width, height } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const logoTop = Math.max(s(56), insets.top + s(30));

  const progress = useTaskProgress(route.params.taskId);
  const { task } = progress;
  const status = task ? deriveTaskStatus(task, progress.state) : 'pending';
  const steps: TaskStep[] =
    task && progress.state
      ? buildSteps(task).map((step, index) => ({
          ...step,
          status: progress.state!.statuses[index],
        }))
      : [];
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // Until the user scrolls, keep the content pinned to the top while it is still laying out.
  const userScrolled = useRef(false);

  const goBack = () => navigation.goBack();

  // A task can only be declined before any work has started on it.
  const canDecline =
    !!task &&
    status === 'pending' &&
    !progress.state?.submitted &&
    (progress.state?.statuses.every(step => step === 'pending') ?? true);

  const askDecline = () => {
    const reasons = ['Not available at that time', 'Vehicle / transport problem', 'Out of station'];
    const decline = async (reason: string) => {
      try {
        await progress.decline(reason);
        navigation.goBack();
      } catch (err: any) {
        Alert.alert(t('Could not decline'), err?.message ?? t('Please check your connection and try again.'));
      }
    };
    Alert.alert(t('Decline task'), t('Why are you declining this task?'), [
      ...reasons.map(reason => ({ text: t(reason), onPress: () => decline(reason) })),
      { text: t('Cancel'), style: 'cancel' as const },
    ]);
  };

  if (!task) {
    return (
      <View style={[styles.root, styles.notFound]}>
        <Text
          allowFontScaling={false}
          style={[styles.notFoundText, { fontSize: fs(26) }]}
        >
          {t('Task not found')}
        </Text>
        <TouchableOpacity onPress={goBack} accessibilityRole="button">
          <Text
            allowFontScaling={false}
            style={[styles.notFoundLink, { fontSize: fs(24) }]}
          >
            {t('Go back')}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const now = Date.now();
  const statusMeta = STATUS_META[status];
  const priority = PRIORITY_META[task.priority];
  const kind = KIND_META[task.kind];
  const evidence = task.evidence ?? DEFAULT_EVIDENCE;
  const completed = status === 'completed';
  const gap = formatTimeGap(task.dueAt, now);
  const assignedAt = getAssignedAt(task);
  const assignedBy = getAssignedBy(task);
  const past = task.dueAt < now;

  const dueColor = completed
    ? GREEN
    : past
    ? STATUS_META.overdue.color
    : TITLE_NAVY;
  const dueNote = completed
    ? null
    : past
    ? t('{gap} delayed', { gap })
    : t('Due in {gap}', { gap });

  // Evidence added here is saved with the task on the backend, same as the progress screens.
  const itemsFor = (index: number) =>
    progress.media(EVIDENCE_BUCKET[evidence[index].kind]).filter(item => item.kind === evidence[index].kind);
  const countFor = (index: number) => itemsFor(index).length;

  const totalSteps = steps.length;
  const doneSteps = steps.filter(step => step.status === 'completed').length;
  const firstOpen = steps.findIndex(step => step.status !== 'completed');
  const currentStep = firstOpen === -1 ? totalSteps : firstOpen + 1;
  const percent = progress.state ? progressPercent(progress.state) : 0;
  const submitted = progress.state?.submitted ?? false;
  const submittedAt = progress.state?.submittedAt;
  const allDone = totalSteps > 0 && doneSteps === totalSteps;
  // After submission the task is waiting for the manager's review.
  const statusLabel = submitted ? t('Submitted') : statusMeta.label;
  const counterText = submitted
    ? t('Submitted for review')
    : allDone
    ? t('All steps completed')
    : t('Step {current} of {total}', {
        current: currentStep,
        total: totalSteps,
      });

  const closeSheet = () => setSheet(null);

  const showGuidelines = () =>
    Alert.alert(
      t('Evidence guidelines'),
      GUIDELINE_PARTS.map(part => t(part)).join('\n\n'),
    );

  const startUpload = async (index: number, source: UploadSource) => {
    try {
      const files = await pickEvidence(evidence[index].kind, source);
      if (files.length > 0) {
        progress.addMedia(EVIDENCE_BUCKET[evidence[index].kind], files);
      }
    } catch (error) {
      Alert.alert(
        t('Upload failed'),
        error instanceof Error ? error.message : t('Please try again.'),
      );
    }
  };

  /** Close the sheet first so the system picker opens on a clean screen. */
  const chooseSource = (index: number, source: UploadSource) => {
    closeSheet();
    setTimeout(() => startUpload(index, source), 250);
  };

  const clearUploads = (index: number) => {
    itemsFor(index).forEach(item => progress.removeMedia(EVIDENCE_BUCKET[evidence[index].kind], item.id));
    closeSheet();
  };

  const iconSize = s(28);
  const sheetOptions: SheetOption[] = [];
  let sheetTitle = '';
  let sheetSubtitle: string | undefined;

  if (sheet?.type === 'types') {
    sheetTitle = t('Add Evidence');
    sheetSubtitle = t('What would you like to add?');
    evidence.forEach((item, index) => {
      sheetOptions.push({
        key: `${item.kind}-${index}`,
        label: `${t(item.title)} (${countFor(index)}/${item.min})`,
        icon: <EvidenceIcon kind={item.kind} size={iconSize} />,
        onPress: () => setSheet({ type: 'source', index }),
      });
    });
  } else if (sheet?.type === 'source') {
    const { index } = sheet;
    const item = evidence[index];
    sheetTitle = t('Add {name}', { name: t(item.title) });
    sheetSubtitle = t('{count} added, minimum {min}', {
      count: countFor(index),
      min: item.min,
    });
    if (item.kind === 'location') {
      sheetOptions.push({
        key: 'location',
        label: t('Capture Current Location'),
        icon: <PinIcon size={iconSize} color={BLUE} />,
        onPress: () => chooseSource(index, 'location'),
      });
    } else {
      if (item.kind === 'document') {
        sheetOptions.push({
          key: 'files',
          label: t('Choose Document'),
          icon: <FileTextIcon size={iconSize} color={BLUE} />,
          onPress: () => chooseSource(index, 'files'),
        });
      }
      if (item.kind !== 'document') {
        sheetOptions.push({
          key: 'camera',
          label: item.kind === 'video' ? t('Record Video') : t('Take Photo'),
          icon: <CameraIcon size={iconSize} color={BLUE} />,
          onPress: () => chooseSource(index, 'camera'),
        });
      }
    }
    if (countFor(index) > 0) {
      sheetOptions.push({
        key: 'remove',
        label: t('Remove All'),
        icon: <TrashIcon size={iconSize} />,
        destructive: true,
        onPress: () => clearUploads(index),
      });
    }
  }

  const sectionTitle = [
    styles.sectionTitle,
    { fontSize: fs(25), lineHeight: fs(32) },
  ];
  const label = [styles.label, { fontSize: fs(15.5), lineHeight: fs(20) }];
  const value = [styles.value, { fontSize: fs(18.5), lineHeight: fs(24) }];
  const cardStyle = [
    styles.card,
    { borderRadius: s(12), padding: s(14), marginTop: s(12) },
  ];
  const compactTiles = width < 460;
  // Phones narrower than this get stacked / two-column layouts so no text has to be cut.
  const narrow = width < 460;
  // The four-column info strips need roughly 430dp; below that they become two columns.
  const gridStrip = narrow;

  const headerTop = logoTop + s(8);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      {/* Scenic Ganga Ghats Sunrise Wallpaper */}
      {/* Photo is nudged up so the ghat temple shows above the white sheet */}
      <ScenicBackground
        variant="home"
        photoOffsetY={Math.round(height * 0.1)}
      />

      {/* Fixed header: logo in the middle, back + title on the left, menu on the right */}
      <View style={{ paddingTop: logoTop }}>
        <View style={styles.brandWrapper}>
          <TabBrandLockup />
        </View>
      </View>

      <TouchableOpacity
        onPress={goBack}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        accessibilityRole="button"
        accessibilityLabel={t('Back')}
        style={[styles.headerLeft, { left: s(20), top: headerTop }]}
      >
        <ChevronLeftIcon size={s(34)} color={BLUE} />
      </TouchableOpacity>

      {/* Title: below the header, above the white sheet */}
      <View style={{ paddingHorizontal: s(20), paddingTop: s(8) }}>
        <HeaderGlow below={s(10)} />
        <HeaderTitle title={t('Task Details')} />
      </View>

      {/* White sheet */}
      <View
        style={[
          styles.sheet,
          {
            marginTop: s(10),
            borderTopLeftRadius: s(22),
            borderTopRightRadius: s(22),
          },
        ]}
      >
        <ScrollView
          ref={scrollRef}
          // Always open at the top, whatever the layout did while loading.
          onLayout={() =>
            scrollRef.current?.scrollTo({ y: 0, animated: false })
          }
          onContentSizeChange={() => {
            if (!userScrolled.current) {
              scrollRef.current?.scrollTo({ y: 0, animated: false });
            }
          }}
          onScrollBeginDrag={() => {
            userScrolled.current = true;
          }}
          style={styles.scroll}
          contentContainerStyle={{
            paddingHorizontal: s(18),
            paddingTop: s(4),
            paddingBottom: s(14),
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Summary */}
          <View style={[cardStyle, { marginTop: s(10) }]}>
            <View style={[styles.summaryRow, narrow && styles.wrapRow]}>
              <View
                style={[
                  styles.kindCircle,
                  {
                    width: s(92),
                    height: s(92),
                    borderRadius: s(46),
                    backgroundColor: kind.background,
                  },
                ]}
              >
                <TaskKindIcon
                  kind={task.kind}
                  size={s(52)}
                  color={kind.color}
                />
              </View>

              <View style={[styles.summaryBody, { marginLeft: s(14) }]}>
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.taskTitle,
                    { fontSize: fs(26), lineHeight: fs(32) },
                  ]}
                >
                  {task.title}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.caseId,
                    { fontSize: fs(19), lineHeight: fs(25) },
                  ]}
                >
                  {t('Case ID')}: {getCaseLabel(task)}
                </Text>
                <View style={[styles.locationRow, { marginTop: s(4) }]}>
                  <PinIcon size={s(26)} color={BLUE} />
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.locationText,
                      {
                        fontSize: fs(19),
                        lineHeight: fs(25),
                        marginLeft: s(6),
                      },
                    ]}
                  >
                    {task.location}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.columnDivider,
                  narrow ? styles.hidden : { marginHorizontal: s(10) },
                ]}
              />

              <View style={narrow ? styles.dueBlockNarrow : { width: s(246) }}>
                <View
                  style={[
                    styles.pill,
                    {
                      minHeight: s(36),
                      borderRadius: s(18),
                      paddingHorizontal: s(14),
                      paddingVertical: s(3),
                      backgroundColor: statusMeta.background,
                    },
                  ]}
                >
                  <StatusIcon
                    status={status}
                    size={s(24)}
                    color={statusMeta.color}
                  />
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.pillText,
                      {
                        fontSize: fs(19),
                        marginLeft: s(8),
                        color: statusMeta.color,
                      },
                    ]}
                  >
                    {statusLabel}
                  </Text>
                </View>

                <View style={[styles.dueRow, { marginTop: s(10) }]}>
                  <ClockIcon size={s(32)} color={dueColor} />
                  <View style={[styles.shrink, { marginLeft: s(8) }]}>
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.dueDate,
                        {
                          fontSize: fs(19),
                          lineHeight: fs(25),
                          color: dueColor,
                        },
                      ]}
                    >
                      Due: {formatDate(task.dueAt)}
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.dueTime,
                        { fontSize: fs(16.5), lineHeight: fs(22) },
                      ]}
                    >
                      {formatTime(task.dueAt)}
                      {dueNote ? (
                        <Text
                          style={{
                            color: dueColor,
                            fontFamily: typography.fonts.medium,
                          }}
                        >
                          {'  |  '}
                          {dueNote}
                        </Text>
                      ) : null}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* Assigned On / Priority / Status / Assigned By */}
          <View
            style={[
              cardStyle,
              styles.stripCard,
              gridStrip && styles.wrapRow,
              { paddingVertical: s(12), paddingHorizontal: s(4) },
            ]}
          >
            <View
              style={[
                styles.stripCell,
                styles.stripDivider,
                { flex: 1.45 },
                gridStrip && styles.halfCell,
              ]}
            >
              <CalendarIcon size={s(30)} color={BLUE} />
              <View style={[styles.shrink, { marginLeft: s(6) }]}>
                <Text allowFontScaling={false} style={label}>
                  {t('Assigned On')}
                </Text>
                <Text allowFontScaling={false} style={value}>
                  {formatDate(assignedAt)}
                </Text>
                <Text allowFontScaling={false} style={label}>
                  {formatTime(assignedAt)}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.stripCell,
                styles.stripDivider,
                gridStrip && styles.halfCell,
              ]}
            >
              <HourglassIcon size={s(30)} color={BLUE} />
              <View style={[styles.shrink, { marginLeft: s(6) }]}>
                <Text allowFontScaling={false} style={label}>
                  {t('Priority')}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[value, { color: priority.color }]}
                >
                  {priority.label}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.stripCell,
                styles.stripDivider,
                gridStrip && styles.halfCell,
              ]}
            >
              <RefreshIcon size={s(30)} color={BLUE} />
              <View style={[styles.shrink, { marginLeft: s(6) }]}>
                <Text allowFontScaling={false} style={label}>
                  {t('Status')}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[value, { color: statusMeta.color }]}
                >
                  {statusLabel}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.stripCell,
                { flex: 1.25 },
                gridStrip && styles.halfCell,
              ]}
            >
              <GroupIcon size={s(30)} color={BLUE} />
              <View style={[styles.shrink, { marginLeft: s(6) }]}>
                <Text allowFontScaling={false} style={label}>
                  {t('Assigned By')}
                </Text>
                <Text allowFontScaling={false} style={value}>
                  {assignedBy.name}
                </Text>
                <Text allowFontScaling={false} style={label}>
                  {assignedBy.team}
                </Text>
              </View>
            </View>
          </View>

          {/* Task Description */}
          <View style={[cardStyle, styles.sectionRow]}>
            <FileTextIcon size={s(34)} color={BLUE} />
            <View style={[styles.sectionBody, { marginLeft: s(12) }]}>
              <Text allowFontScaling={false} style={sectionTitle}>
                {t('Task Description')}
              </Text>
              <Text
                allowFontScaling={false}
                style={[
                  styles.paragraph,
                  { fontSize: fs(20), lineHeight: fs(29), marginTop: s(2) },
                ]}
              >
                {task.longDescription ?? task.description}
              </Text>
            </View>
          </View>

          {/* Body Details */}
          <View style={cardStyle}>
            <View style={styles.headerRow}>
              <GroupIcon size={s(34)} color={BLUE} />
              <Text
                allowFontScaling={false}
                style={[sectionTitle, { marginLeft: s(12) }]}
              >
                {t('Body Details')}
              </Text>
            </View>
            <View
              style={[
                styles.bodyStrip,
                gridStrip && styles.wrapRow,
                {
                  borderRadius: s(10),
                  paddingVertical: s(12),
                  marginTop: s(10),
                },
              ]}
            >
              {[
                {
                  label: t('Body No. / Case ID'),
                  value: task.bodyDetails.bodyId,
                },
                { label: t('Gender'), value: task.bodyDetails.gender },
                { label: t('Approx. Age'), value: task.bodyDetails.approxAge },
                { label: t('Handover By'), value: task.bodyDetails.handoverBy },
                { label: t('Location'), value: task.location },
              ].map((item, index, list) => (
                <View
                  key={item.label}
                  style={[
                    styles.bodyCell,
                    gridStrip && styles.halfCell,
                    { paddingHorizontal: s(8) },
                    gridStrip && { paddingVertical: s(6) },
                    !gridStrip &&
                      index < list.length - 1 &&
                      styles.stripDivider,
                  ]}
                >
                  <Text allowFontScaling={false} style={label}>
                    {item.label}
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={[value, { color: TITLE_NAVY }]}
                  >
                    {item.value}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Required Evidence */}
          <View style={cardStyle}>
            <View style={styles.headerRow}>
              <ImageIcon size={s(34)} color={BLUE} />
              <Text
                allowFontScaling={false}
                style={[sectionTitle, { marginLeft: s(12), flex: 1 }]}
              >
                {t('Required Evidence')}
              </Text>
              <TouchableOpacity
                onPress={showGuidelines}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                style={styles.guidelines}
              >
                <FileTextIcon size={s(24)} color={BLUE} />
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.guidelinesText,
                    { fontSize: fs(17), marginLeft: s(5) },
                  ]}
                >
                  {t('View Guidelines')}
                </Text>
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.evidenceRow,
                narrow && styles.wrapRow,
                { marginTop: s(10), columnGap: s(8), rowGap: s(8) },
              ]}
            >
              {evidence.map((item, index) => (
                <TouchableOpacity
                  key={`${item.kind}-${index}`}
                  activeOpacity={0.8}
                  onPress={showGuidelines}
                  accessibilityRole="button"
                  accessibilityLabel={`${t(item.title)}, ${
                    item.kind === 'location'
                      ? t('Required')
                      : t('Min {min}', { min: item.min })
                  }`}
                  style={[
                    styles.evidenceTile,
                    compactTiles && styles.evidenceTileColumn,
                    narrow && styles.evidenceTileHalf,
                    {
                      borderRadius: s(10),
                      paddingVertical: s(8),
                      paddingHorizontal: s(6),
                    },
                  ]}
                >
                  <EvidenceIcon kind={item.kind} size={s(30)} />
                  <View
                    style={[
                      styles.shrink,
                      compactTiles
                        ? { marginTop: s(4), alignItems: 'center' }
                        : { marginLeft: s(8) },
                    ]}
                  >
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.evidenceTitle,
                        { fontSize: fs(15.5), lineHeight: fs(20) },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.evidenceSub,
                        { fontSize: fs(14), lineHeight: fs(18) },
                      ]}
                    >
                      {item.kind === 'location'
                        ? t('Required')
                        : t('Min {min}', { min: item.min })}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Task Progress */}
          <View style={cardStyle}>
            <View style={[styles.progressHeader, narrow && styles.wrapRow]}>
              <TaskKindIcon kind="checklist" size={s(34)} color={BLUE} />
              <Text
                allowFontScaling={false}
                style={[sectionTitle, { marginLeft: s(12), flex: 1 }]}
              >
                {t('Task Progress')}
              </Text>
              <View style={narrow ? styles.counterNarrow : { width: s(240) }}>
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.stepCounter,
                    { fontSize: fs(17), lineHeight: fs(22) },
                  ]}
                >
                  {counterText}
                </Text>
                <View style={[styles.progressRow, { marginTop: s(4) }]}>
                  <View
                    style={[
                      styles.progressTrack,
                      { height: s(10), borderRadius: s(5) },
                    ]}
                    accessibilityRole="progressbar"
                    accessibilityValue={{ min: 0, max: 100, now: percent }}
                  >
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${percent}%`, borderRadius: s(5) },
                        allDone && styles.progressFillDone,
                      ]}
                    />
                  </View>
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.percentText,
                      { fontSize: fs(17), marginLeft: s(10) },
                    ]}
                  >
                    {percent}%
                  </Text>
                </View>
              </View>
            </View>

            {submitted ? (
              <View
                style={[
                  styles.progressBanner,
                  styles.bannerDone,
                  { borderRadius: s(10), padding: s(10), marginTop: s(10) },
                ]}
              >
                <CheckCircleIcon size={s(28)} color={GREEN} />
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.bannerText,
                    {
                      fontSize: fs(17),
                      lineHeight: fs(23),
                      marginLeft: s(10),
                      color: '#14532D',
                    },
                  ]}
                >
                  {submittedAt
                    ? t(
                        'Submitted for review on {date}. Your manager will review it.',
                        {
                          date: `${formatDate(submittedAt)}, ${formatTime(
                            submittedAt,
                          )}`,
                        },
                      )
                    : t('Submitted for review. Your manager will review it.')}
                </Text>
              </View>
            ) : allDone ? (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() =>
                  navigation.navigate('TaskSummary', { taskId: task.id })
                }
                accessibilityRole="button"
                style={[
                  styles.progressBanner,
                  styles.bannerReady,
                  { borderRadius: s(10), padding: s(10), marginTop: s(10) },
                ]}
              >
                <CheckCircleIcon size={s(28)} color={BLUE} />
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.bannerText,
                    {
                      fontSize: fs(17),
                      lineHeight: fs(23),
                      marginLeft: s(10),
                      color: TITLE_NAVY,
                    },
                  ]}
                >
                  {t('All steps are completed. Tap to review and submit.')}
                </Text>
                <ChevronRightIcon size={s(22)} color={NAVY} />
              </TouchableOpacity>
            ) : null}

            <View style={{ marginTop: s(8) }}>
              {steps.map((step, index) => {
                const meta = STEP_META[step.status];
                const first = index === 0;
                const last = index === steps.length - 1;
                const circleColor =
                  step.status === 'completed'
                    ? GREEN
                    : step.status === 'in_progress'
                    ? TITLE_NAVY
                    : '#9AA6B8';
                return (
                  <TouchableOpacity
                    key={step.title}
                    activeOpacity={0.8}
                    onPress={() =>
                      navigation.navigate('TaskProgress', {
                        taskId: task.id,
                        step: index,
                      })
                    }
                    accessibilityRole="button"
                    accessibilityLabel={t('Step {n}, {title}, {status}', {
                      n: index + 1,
                      title: step.title,
                      status: meta.label,
                    })}
                    style={[
                      styles.stepRow,
                      step.status === 'in_progress' && styles.stepRowActive,
                      {
                        paddingVertical: s(10),
                        paddingRight: s(6),
                        borderRadius: s(8),
                      },
                    ]}
                  >
                    <View style={[styles.stepLeft, { width: s(46) }]}>
                      <View
                        style={[
                          styles.stepLine,
                          { top: first ? '50%' : 0, bottom: last ? '50%' : 0 },
                        ]}
                      />
                      <View
                        style={[
                          styles.stepCircle,
                          {
                            width: s(34),
                            height: s(34),
                            borderRadius: s(17),
                            backgroundColor: circleColor,
                          },
                        ]}
                      >
                        {step.status === 'completed' ? (
                          <CheckIcon size={s(20)} color="#FFFFFF" />
                        ) : (
                          <Text
                            allowFontScaling={false}
                            style={[styles.stepNumber, { fontSize: fs(18) }]}
                          >
                            {index + 1}
                          </Text>
                        )}
                      </View>
                    </View>

                    <View style={[styles.stepBody, { marginLeft: s(8) }]}>
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.stepTitle,
                          { fontSize: fs(19.5), lineHeight: fs(25) },
                        ]}
                      >
                        {step.title}
                      </Text>
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.stepSub,
                          { fontSize: fs(16.5), lineHeight: fs(22) },
                        ]}
                      >
                        {step.subtitle}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.stepPill,
                        {
                          minHeight: s(34),
                          borderRadius: s(17),
                          paddingHorizontal: s(10),
                          paddingVertical: s(3),
                          marginLeft: s(6),
                          backgroundColor: meta.background,
                        },
                      ]}
                    >
                      <View
                        style={{
                          width: s(11),
                          height: s(11),
                          borderRadius: s(6),
                          backgroundColor: meta.color,
                        }}
                      />
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.stepPillText,
                          {
                            fontSize: fs(16.5),
                            marginLeft: s(6),
                            color: meta.color,
                          },
                        ]}
                      >
                        {meta.label}
                      </Text>
                    </View>
                    {narrow ? null : (
                      <View style={{ marginLeft: s(4) }}>
                        <ChevronRightIcon size={s(22)} color={NAVY} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ScrollView>

        {/* Actions (fixed above the tab bar) */}
        <View
          style={[
            styles.actions,
            {
              paddingHorizontal: s(18),
              paddingTop: s(10),
              paddingBottom: tabBarHeight + s(10),
              columnGap: s(12),
            },
          ]}
        >
          {canDecline && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={askDecline}
              accessibilityRole="button"
              style={[
                styles.actionButton,
                styles.actionDecline,
                { flex: 0.7, minHeight: s(60), borderRadius: s(12), paddingHorizontal: s(8) },
              ]}
            >
              <Text allowFontScaling={false} style={[styles.actionText, { fontSize: fs(20), color: '#D32F2F' }]}>
                {t('Decline')}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() =>
              submitted && !progress.state?.edited
                ? navigation.navigate(
                    progress.state
                      ? submissionRoute(progress.state)
                      : 'TaskSubmitted',
                    { taskId: task.id },
                  )
                : allDone || submitted
                ? navigation.navigate('TaskSummary', { taskId: task.id })
                : navigation.navigate('TaskProgress', { taskId: task.id })
            }
            accessibilityRole="button"
            style={[
              styles.actionButton,
              styles.actionOutlined,
              {
                minHeight: s(60),
                borderRadius: s(12),
                paddingHorizontal: s(8),
              },
            ]}
          >
            <MessageIcon size={s(28)} color={BLUE} />
            <Text
              allowFontScaling={false}
              style={[
                styles.actionText,
                { fontSize: fs(20), marginLeft: s(10), color: BLUE },
              ]}
            >
              {submitted
                ? progress.state?.edited
                  ? t('Resubmit Updates')
                  : t('View Submission')
                : allDone
                ? t('Submit for Review')
                : t('Update Status')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setSheet({ type: 'types' })}
            accessibilityRole="button"
            style={[
              styles.actionButton,
              styles.actionFilled,
              {
                minHeight: s(60),
                borderRadius: s(12),
                paddingHorizontal: s(8),
              },
            ]}
          >
            <CameraIcon size={s(28)} color="#FFFFFF" />
            <Text
              allowFontScaling={false}
              style={[
                styles.actionText,
                { fontSize: fs(20), marginLeft: s(10), color: '#FFFFFF' },
              ]}
            >
              {t('Add Evidence')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <UploadSheet
        visible={sheet !== null}
        title={sheetTitle}
        subtitle={sheetSubtitle}
        options={sheetOptions}
        onClose={closeSheet}
      />

      <BottomTabBar active="tasks" onActiveTabPress={goBack} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF5EE',
  },
  notFound: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFoundText: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  notFoundLink: {
    fontFamily: typography.fonts.medium,
    color: BLUE,
    marginTop: 12,
  },
  brandWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLeft: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
  },
  headerRight: {
    position: 'absolute',
    zIndex: 10,
  },
  screenTitle: {
    fontFamily: typography.fonts.medium,
    color: TITLE_NAVY,
  },
  sheet: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    overflow: 'hidden',
  },
  scroll: {
    flex: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4EAF3',
  },
  shrink: {
    flexShrink: 1,
    minWidth: 0,
  },
  wrapRow: {
    flexWrap: 'wrap',
  },
  hidden: {
    display: 'none',
  },
  halfCell: {
    flex: 0,
    flexBasis: '50%',
    width: '50%',
    borderRightWidth: 0,
    paddingVertical: 8,
  },
  dueBlockNarrow: {
    width: '100%',
    marginTop: 10,
  },
  counterNarrow: {
    width: '100%',
    marginTop: 8,
  },
  evidenceTileHalf: {
    flex: 0,
    flexGrow: 1,
    flexBasis: '45%',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  kindCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryBody: {
    flex: 1,
    minWidth: 0,
  },
  taskTitle: {
    fontFamily: typography.fonts.bold,
    color: TITLE_NAVY,
  },
  caseId: {
    fontFamily: typography.fonts.medium,
    color: GOLD,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    flexShrink: 1,
    fontFamily: typography.fonts.regular,
    color: TITLE_NAVY,
  },
  columnDivider: {
    alignSelf: 'stretch',
    width: 1,
    backgroundColor: '#E4EAF3',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  pillText: {
    fontFamily: typography.fonts.medium,
  },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dueDate: {
    fontFamily: typography.fonts.bold,
  },
  dueTime: {
    fontFamily: typography.fonts.regular,
    color: GREY,
  },
  stripCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stripCell: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    // Top-aligned so every label ("Assigned On", "Priority", ...) sits on the same line.
    alignItems: 'flex-start',
    alignSelf: 'stretch',
    paddingHorizontal: 6,
  },
  stripDivider: {
    borderRightWidth: 1,
    borderRightColor: '#E4EAF3',
  },
  label: {
    fontFamily: typography.fonts.regular,
    color: GREY,
  },
  value: {
    fontFamily: typography.fonts.medium,
    color: TITLE_NAVY,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  sectionBody: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    fontFamily: typography.fonts.bold,
    color: TITLE_NAVY,
  },
  paragraph: {
    fontFamily: typography.fonts.regular,
    color: '#3D4C66',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bodyStrip: {
    flexDirection: 'row',
    backgroundColor: TILE_BLUE,
  },
  bodyCell: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'flex-start',
  },
  guidelines: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  guidelinesText: {
    fontFamily: typography.fonts.medium,
    color: BLUE,
    textDecorationLine: 'underline',
  },
  evidenceRow: {
    flexDirection: 'row',
  },
  evidenceTile: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TILE_BLUE,
    borderWidth: 1,
    borderColor: '#DCE7F6',
  },
  evidenceTileColumn: {
    flexDirection: 'column',
    justifyContent: 'center',
  },
  evidenceTitle: {
    fontFamily: typography.fonts.medium,
    color: TITLE_NAVY,
  },
  evidenceSub: {
    fontFamily: typography.fonts.regular,
    color: GREY,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepCounter: {
    fontFamily: typography.fonts.medium,
    color: TITLE_NAVY,
    textAlign: 'right',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressTrack: {
    flex: 1,
    backgroundColor: '#DCE7F6',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: TITLE_NAVY,
  },
  progressFillDone: {
    backgroundColor: GREEN,
  },
  progressBanner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bannerDone: {
    backgroundColor: '#E6F6EC',
    borderWidth: 1,
    borderColor: '#BFE3CB',
  },
  bannerReady: {
    backgroundColor: '#EAF2FC',
    borderWidth: 1,
    borderColor: '#C9DCF3',
  },
  bannerText: {
    flex: 1,
    fontFamily: typography.fonts.medium,
  },
  percentText: {
    fontFamily: typography.fonts.medium,
    color: TITLE_NAVY,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepRowActive: {
    backgroundColor: '#EAF2FC',
  },
  stepLeft: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLine: {
    position: 'absolute',
    width: 2,
    backgroundColor: '#C9D3E2',
  },
  stepCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumber: {
    fontFamily: typography.fonts.bold,
    color: '#FFFFFF',
  },
  stepBody: {
    flex: 1,
    minWidth: 0,
  },
  stepTitle: {
    fontFamily: typography.fonts.bold,
    color: TITLE_NAVY,
  },
  stepSub: {
    fontFamily: typography.fonts.regular,
    color: GREY,
  },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepPillText: {
    fontFamily: typography.fonts.medium,
  },
  actions: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
  },
  actionButton: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionOutlined: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: BLUE,
  },
  actionDecline: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#D32F2F',
  },
  actionFilled: {
    backgroundColor: TITLE_NAVY,
  },
  actionText: {
    flexShrink: 1,
    fontFamily: typography.fonts.medium,
  },
});
