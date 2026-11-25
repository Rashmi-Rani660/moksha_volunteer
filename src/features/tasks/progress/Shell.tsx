import React, { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScenicBackground } from '../../../components/brand';
import { TabBrandLockup } from '../../../components/layout/TabBrandLockup';
import { HeaderTitle } from '../../../components/layout/HeaderTitle';
import { HeaderGlow } from '../../../components/layout/HeaderGlow';
import { BottomTabBar, useTabBarHeight } from '../../../components/navigation/BottomTabBar';
import { useKeyboardVisible } from '../../../hooks/useKeyboardVisible';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ClockIcon,
  PinIcon,
  TaskKindIcon,
} from '../components/TaskIcons';
import { formatDate, formatTime, formatTimeGap, getCaseLabel, KIND_META, StepStatus, STEP_META, Task } from '../data';
import { BLUE, GREEN, GREY, KeepVisibleContext, RED, TITLE_NAVY } from './common';
import type { TaskProgressState } from './store';

interface ShellProps {
  title: string;
  /** Smaller line under the title. */
  subtitle?: string;
  onBack: () => void;
  /** Fixed action buttons above the tab bar. */
  footer?: ReactNode;
  /** Changing this scrolls the content back to the top (e.g. when the step changes). */
  scrollKey?: string | number;
  children: ReactNode;
}

/** Scenic header, white sheet with scrolling content, fixed actions and the tab bar. */
export const TaskScreenShell: React.FC<ShellProps> = ({ title, subtitle, onBack, footer, scrollKey, children }) => {
  const { s, height } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const keyboardVisible = useKeyboardVisible();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const logoTop = Math.max(s(56), insets.top + s(30));
  const headerTop = logoTop + s(8);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [scrollKey]);

  // The window does not shrink for the keyboard here, so the page gets that much extra room at
  // the bottom; otherwise a field near the end could never be scrolled above the keyboard.
  const offsetY = useRef(0);
  const keyboardTop = useRef<number | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  /** Scrolls so the field being typed in stays just above the keyboard. */
  const keepVisible = useCallback(() => {
    const top = keyboardTop.current;
    if (top === null) {
      return;
    }
    const input = TextInput.State.currentlyFocusedInput?.();
    input?.measureInWindow((_x, y, _w, h) => {
      const overlap = y + h - (top - 24);
      if (overlap > 0) {
        scrollRef.current?.scrollTo({ y: offsetY.current + overlap, animated: true });
      }
    });
  }, []);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', event => {
      keyboardTop.current = event.endCoordinates.screenY;
      setKeyboardHeight(event.endCoordinates.height);
      // Wait for the extra room to be laid out first.
      setTimeout(keepVisible, 250);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      keyboardTop.current = null;
      setKeyboardHeight(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [keepVisible]);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <ScenicBackground variant="home" photoOffsetY={Math.round(height * 0.1)} />

      <View style={{ paddingTop: logoTop }}>
        <View style={styles.center}>
          <TabBrandLockup />
        </View>
      </View>

      <TouchableOpacity
        onPress={onBack}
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
        <HeaderTitle title={title} subtitle={subtitle} />
      </View>

      <View
        style={[
          styles.sheet,
          { marginTop: s(10), borderTopLeftRadius: s(22), borderTopRightRadius: s(22) },
        ]}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={{
            paddingHorizontal: s(18),
            paddingTop: s(4),
            paddingBottom: s(16) + keyboardHeight,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          scrollEventThrottle={16}
          onScroll={event => {
            offsetY.current = event.nativeEvent.contentOffset.y;
          }}
        >
          <KeepVisibleContext.Provider value={keepVisible}>{children}</KeepVisibleContext.Provider>
        </ScrollView>

        {footer && !keyboardVisible ? (
          <View
            style={[
              styles.footer,
              {
                paddingHorizontal: s(18),
                paddingTop: s(10),
                paddingBottom: tabBarHeight + s(10),
              },
            ]}
          >
            {footer}
          </View>
        ) : null}
      </View>

      {!keyboardVisible && <BottomTabBar active="tasks" onActiveTabPress={onBack} />}
    </View>
  );
};

interface HeaderCardProps {
  task: Task;
  completed: boolean;
  /** When set, shows "Completed On" instead of the due date. */
  completedAt?: number;
}

/** Icon, title, case id, location and due / completed info that tops every progress screen. */
export const TaskHeaderCard: React.FC<HeaderCardProps> = ({ task, completed, completedAt }) => {
  const { s, fsl: fs, width } = useDesignScale();
  const { t } = useT();
  const narrow = width < 460;
  const kind = KIND_META[task.kind];
  const now = Date.now();
  const past = task.dueAt < now;
  const gap = formatTimeGap(task.dueAt, now);

  const pill = completed
    ? { label: t('Completed'), color: GREEN, background: '#E3F5E8', overdue: false }
    : past
    ? { label: t('Overdue'), color: RED, background: '#FDE8E8', overdue: true }
    : { label: t('On Track'), color: GREEN, background: '#E3F5E8', overdue: false };
  const dueColor = past ? RED : TITLE_NAVY;

  return (
    <View style={[styles.headerCard, narrow && styles.wrap, { borderRadius: s(12), padding: s(12), marginTop: s(10) }]}>
      <View
        style={[styles.kindCircle, { width: s(76), height: s(76), borderRadius: s(38), backgroundColor: kind.background }]}
      >
        <TaskKindIcon kind={task.kind} size={s(44)} color={kind.color} />
      </View>

      <View style={[styles.grow, { marginLeft: s(12) }]}>
        <Text allowFontScaling={false} style={[styles.taskTitle, { fontSize: fs(26), lineHeight: fs(32) }]}>
          {task.title}
        </Text>
        <Text allowFontScaling={false} style={[styles.caseId, { fontSize: fs(19), lineHeight: fs(25) }]}>
          {t('Case ID')}: {getCaseLabel(task)}
        </Text>
        <View style={[styles.row, { marginTop: s(2) }]}>
          <PinIcon size={s(22)} color={BLUE} />
          <Text allowFontScaling={false} style={[styles.location, { fontSize: fs(19), lineHeight: fs(25), marginLeft: s(5) }]}>
            {task.location}
          </Text>
        </View>
      </View>

      <View style={[styles.divider, narrow ? styles.hidden : { marginHorizontal: s(8) }]} />

      <View style={narrow ? styles.dueNarrow : { width: s(226) }}>
        <View
          style={[styles.pill, { minHeight: s(34), borderRadius: s(17), paddingHorizontal: s(12), paddingVertical: s(3), backgroundColor: pill.background }]}
        >
          {pill.overdue ? (
            <AlertCircleIcon size={s(22)} color={pill.color} />
          ) : (
            <CheckCircleIcon size={s(22)} color={pill.color} />
          )}
          <Text allowFontScaling={false} style={[styles.pillText, { fontSize: fs(19), marginLeft: s(7), color: pill.color }]}>
            {pill.label}
          </Text>
        </View>

        {completed && completedAt ? (
          <View style={[styles.row, { marginTop: s(8) }]}>
            <CalendarIcon size={s(28)} color={BLUE} />
            <View style={[styles.grow, { marginLeft: s(7) }]}>
              <Text allowFontScaling={false} style={[styles.small, { fontSize: fs(16.5), lineHeight: fs(22) }]}>
                {t('Completed On')}
              </Text>
              <Text allowFontScaling={false} style={[styles.dueDate, { fontSize: fs(19), lineHeight: fs(25), color: TITLE_NAVY }]}>
                {formatDate(completedAt)}, {formatTime(completedAt)}
              </Text>
            </View>
          </View>
        ) : (
          <View style={[styles.row, { marginTop: s(8) }]}>
            <ClockIcon size={s(28)} color={dueColor} />
            <View style={[styles.grow, { marginLeft: s(7) }]}>
              <Text allowFontScaling={false} style={[styles.dueDate, { fontSize: fs(19), lineHeight: fs(25), color: dueColor }]}>
                {t('Due: {date}', { date: formatDate(task.dueAt) })}
              </Text>
              <Text allowFontScaling={false} style={[styles.small, { fontSize: fs(16.5), lineHeight: fs(22) }]}>
                {formatTime(task.dueAt)}
                <Text style={{ color: dueColor, fontFamily: typography.fonts.medium }}>
                  {'  |  '}
                  {past ? t('{gap} delayed', { gap }) : t('{gap} left', { gap })}
                </Text>
              </Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
};

/** One-word step names so they stay big and on one line. */
export const STEP_SHORT = ['Preparation', 'Transport', 'Cremation', 'Evidence', 'Handover'];

/** Label sizes for a row of five step columns, capped so the longest word still fits its column. */
export const useStepLabelSizes = () => {
  const { s, fsl, width } = useDesignScale();
  const column = (width - s(36)) / 5;
  const name = Math.min(fsl(21), column / 6.3);
  // "In Progress" is the longest status; keep it no bigger than the step name above it.
  const status = Math.min(fsl(18), column / 6.3, name * 0.95);
  return { column, name, status, circle: Math.min(s(50), column * 0.62) };
};

interface StepperProps {
  statuses: StepStatus[];
  /** The step being looked at (0-based). */
  current: number;
  onSelect: (index: number) => void;
  /** Colour of the finished line: blue while working, green once everything is done. */
  doneColor?: string;
}

/** Five numbered circles joined by a line, each with its short name and status. */
export const StepperBar: React.FC<StepperProps> = ({ statuses, current, onSelect, doneColor = '#14407F' }) => {
  const { s } = useDesignScale();
  const { t } = useT();
  const sizes = useStepLabelSizes();
  const circle = sizes.circle;
  const lineTop = circle / 2 - 2;
  const idleLine = '#D3DFEF';

  return (
    <View style={[styles.stepper, { marginTop: s(12) }]}>
      {statuses.map((status, index) => {
        const meta = STEP_META[status];
        const done = status === 'completed';
        const leftColor = statuses[index - 1] === 'completed' ? doneColor : idleLine;
        const rightColor = done ? doneColor : idleLine;
        const selected = index === current;
        const circleColor = status === 'pending' ? '#9AA6B8' : '#14407F';
        return (
          <TouchableOpacity
            key={index}
            activeOpacity={0.8}
            onPress={() => onSelect(index)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={t('Step {n}, {title}, {status}', { n: index + 1, title: t(STEP_SHORT[index]), status: meta.label })}
            style={styles.stepCell}
          >
            {index > 0 && <View style={[styles.line, { top: lineTop, height: s(4), left: 0, right: '50%', backgroundColor: leftColor }]} />}
            {index < statuses.length - 1 && (
              <View style={[styles.line, { top: lineTop, height: s(4), left: '50%', right: 0, backgroundColor: rightColor }]} />
            )}
            <View
              style={[
                styles.circleRing,
                {
                  width: circle + s(8),
                  height: circle + s(8),
                  borderRadius: (circle + s(8)) / 2,
                  borderColor: selected ? '#4D8DE0' : 'transparent',
                },
              ]}
            >
              <View style={[styles.circle, { width: circle, height: circle, borderRadius: circle / 2, backgroundColor: circleColor }]}>
                <Text allowFontScaling={false} style={[styles.circleText, { fontSize: circle * 0.46 }]}>
                  {index + 1}
                </Text>
              </View>
              {done ? (
                <View style={[styles.doneBadge, { width: s(20), height: s(20), borderRadius: s(10), right: s(-6), top: s(2) }]}>
                  <CheckMarkTiny size={s(13)} />
                </View>
              ) : null}
            </View>
            <Text
              allowFontScaling={false}
              style={[styles.stepLabel, { fontSize: sizes.name, lineHeight: sizes.name * 1.25, marginTop: s(4), color: selected ? TITLE_NAVY : GREY }]}
            >
              {t(STEP_SHORT[index])}
            </Text>
            <Text allowFontScaling={false} style={[styles.stepStatus, { fontSize: sizes.status, lineHeight: sizes.status * 1.25, color: status === 'in_progress' ? '#D9730D' : meta.color }]}>
              {meta.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const CheckMarkTiny: React.FC<{ size: number }> = ({ size }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <Text allowFontScaling={false} style={{ color: '#FFFFFF', fontSize: size, lineHeight: size + 1, fontFamily: typography.fonts.bold }}>
      {'✓'}
    </Text>
  </View>
);

export const stepsDone = (state: TaskProgressState) => state.statuses.every(status => status === 'completed');

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FAF5EE' },
  center: { alignItems: 'center', justifyContent: 'center' },
  headerLeft: { position: 'absolute', flexDirection: 'row', alignItems: 'center', zIndex: 10 },
  headerRight: { position: 'absolute', zIndex: 10 },
  screenTitle: { fontFamily: typography.fonts.medium, color: TITLE_NAVY },
  screenSubtitle: { fontFamily: typography.fonts.regular, color: BLUE },
  sheet: { flex: 1, backgroundColor: 'rgba(255, 255, 255, 0.97)', overflow: 'hidden' },
  scroll: { flex: 1 },
  footer: { backgroundColor: '#FFFFFF' },
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1, minWidth: 0 },
  wrap: { flexWrap: 'wrap' },
  hidden: { display: 'none' },
  dueNarrow: { width: '100%', marginTop: 10 },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4EAF3',
  },
  kindCircle: { alignItems: 'center', justifyContent: 'center' },
  taskTitle: { fontFamily: typography.fonts.bold, color: TITLE_NAVY },
  caseId: { fontFamily: typography.fonts.medium, color: '#B8761F' },
  location: { flexShrink: 1, fontFamily: typography.fonts.regular, color: TITLE_NAVY },
  divider: { alignSelf: 'stretch', width: 1, backgroundColor: '#E4EAF3' },
  pill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  pillText: { fontFamily: typography.fonts.medium },
  dueDate: { fontFamily: typography.fonts.bold },
  small: { fontFamily: typography.fonts.regular, color: GREY },
  stepper: { flexDirection: 'row' },
  stepCell: { flex: 1, alignItems: 'center' },
  line: { position: 'absolute' },
  circleRing: { alignItems: 'center', justifyContent: 'center', borderWidth: 2.5 },
  circle: { alignItems: 'center', justifyContent: 'center' },
  circleText: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  doneBadge: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GREEN,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  stepLabel: { fontFamily: typography.fonts.medium, textAlign: 'center' },
  stepStatus: { fontFamily: typography.fonts.medium, textAlign: 'center' },
});
