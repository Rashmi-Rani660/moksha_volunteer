import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScenicBackground } from '../../../components/brand';
import { TabBrandLockup } from '../../../components/layout/TabBrandLockup';
import { ScreenHeaderBar } from '../../../components/layout/ScreenHeaderBar';
import { BottomTabBar, useTabBarHeight } from '../../../components/navigation/BottomTabBar';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useKeyboardVisible } from '../../../hooks/useKeyboardVisible';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useFamilyCases } from '../../family/store';
import { GreetingIdentity } from '../../../components/layout/GreetingIdentity';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { TaskCard } from '../components/TaskCard';
import {
  ListIcon,
  SearchIcon,
  SortIcon,
  StatusIcon,
} from '../components/TaskIcons';
import { STATUS_META, Task, TaskStatus } from '../data';
import { useRefreshTasksOnFocus, useTaskViews, useTasksLoadingState } from '../progress/store';

const NAVY = '#082855';
const BLUE = '#1E56A0';

type FilterKey = 'all' | TaskStatus;

// A finished task leaves this screen on its own (it stays in the admin); so there is no 'Completed' tab.
const STATUS_FILTERS: TaskStatus[] = ['pending', 'in_progress', 'overdue'];

const matchesQuery = (task: Task, query: string) => {
  const q = query.trim().toLowerCase();
  if (!q) {
    return true;
  }
  return [task.title, task.description, task.sewaId, task.location].some(field =>
    field.toLowerCase().includes(q),
  );
};

export const TasksScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'Tasks'>>();
  const { s, fst: fs, height } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const logoTop = Math.max(s(24), insets.top + 4);

  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');
  const [sortByDue, setSortByDue] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const keyboardVisible = useKeyboardVisible();
  // Loading / error state from the live API
  const { loading, error, reload } = useTasksLoadingState();
  useRefreshTasksOnFocus();
  // Status and progress follow the work done on each task (steps completed, submitted, ...).
  const allTasks = useTaskViews();
  // Opened from Family Support: only the chosen case's tasks. From the tab bar / Home: all of them.
  const { params } = useRoute<ScreenRouteProp<'Tasks'>>();
  const familyCase = useFamilyCases().find(item => item.id === params?.caseId);
  // Completed tasks drop off the list as soon as the task is submitted / marked complete.
  const tasks = useMemo(() => {
    const open = allTasks.filter(task => task.status !== 'completed');
    return params?.caseId ? open.filter(task => task.caseId === params.caseId) : open;
  }, [allTasks, params?.caseId]);

  const counts = useMemo(() => {
    const result: Record<FilterKey, number> = {
      all: tasks.length,
      pending: 0,
      in_progress: 0,
      overdue: 0,
      completed: 0,
    };
    tasks.forEach(task => {
      result[task.status] += 1;
    });
    return result;
  }, [tasks]);

  const visibleTasks = useMemo(() => {
    const list = tasks.filter(
      task => (filter === 'all' || task.status === filter) && matchesQuery(task, query),
    );
    return sortByDue ? [...list].sort((a, b) => a.dueAt - b.dueAt) : list;
  }, [tasks, filter, query, sortByDue]);

  const handleTaskPress = (task: Task) => {
    navigation.navigate('TaskDetails', { taskId: task.id });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      {/* Scenic Ganga Ghats Sunrise Wallpaper */}
      <ScenicBackground variant="home" photoOffsetY={Math.round(height * 0.08)} />

      {/* Same top bar as Schedule, Notifications and Profile */}
      {!keyboardVisible && (
        <ScreenHeaderBar title={t('My Tasks')} subtitle={t('View and manage your assigned work')} />
      )}

      {/* Fixed header: logo, greeting, title, filters and search stay put; only the task list scrolls */}
      <View style={{ paddingTop: keyboardVisible ? insets.top + s(8) : logoTop }}>
        {/* Brand Lockup with Logo only */}
        <View style={[styles.brandWrapper, keyboardVisible && styles.hidden]}>
          <TabBrandLockup />
        </View>

        {/* User Greeting Block */}
        <View style={[{ marginTop: s(46) }, keyboardVisible && styles.hidden]}>
          {/* White glow: the photo fades to white behind the greeting and melts into the sheet */}
          <View style={[StyleSheet.absoluteFill, { top: s(-60) }]} pointerEvents="none">
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="tasksGreetingGlow" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
                  <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0.55} />
                  <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.93} />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#tasksGreetingGlow)" />
            </Svg>
          </View>

          <View style={{ paddingHorizontal: s(22), paddingBottom: s(10) }}>
            <GreetingIdentity withIcons />
          </View>
        </View>

        {/* Thin golden divider between the greeting and the tasks section */}
        <View
          pointerEvents="none"
          style={[
            keyboardVisible && styles.hidden,
            { height: s(5), marginHorizontal: s(22), borderRadius: s(3), overflow: 'hidden' },
          ]}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="tasksDivider" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#B98625" stopOpacity={0.55} />
                <Stop offset="0.12" stopColor="#B98625" stopOpacity={1} />
                <Stop offset="0.5" stopColor="#E9B93C" stopOpacity={1} />
                <Stop offset="0.88" stopColor="#B98625" stopOpacity={1} />
                <Stop offset="1" stopColor="#B98625" stopOpacity={0.55} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#tasksDivider)" />
          </Svg>
        </View>

        {/* Title, filters and search */}
        <View style={[styles.sheet, { paddingHorizontal: s(22), paddingTop: s(12) }]}>
          {/* Title + New Task */}
          <View style={styles.titleRow}>
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[styles.title, styles.titleText, { fontSize: fs(36), lineHeight: fs(44) }]}
            >
              {t('Task List')}
            </Text>
          </View>

          {familyCase && (
            <View style={[styles.caseChip, { borderRadius: s(12), paddingVertical: s(8), paddingHorizontal: s(14), marginTop: s(8) }]}>
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.caseChipText, { fontSize: fs(21) }]}>
                {familyCase.caseNo}  •  {t(familyCase.family)}
              </Text>
            </View>
          )}

          {/* Status filter tabs: five equal-width cells so they line up on every screen width */}
          <View style={[styles.chipRow, { marginTop: s(12), columnGap: s(7) }]}>
            {(['all', ...STATUS_FILTERS] as FilterKey[]).map(key => {
              const selected = filter === key;
              const meta = key === 'all' ? null : STATUS_META[key];
              const textColor = key === 'all' ? (selected ? '#FFFFFF' : NAVY) : meta!.color;
              const background =
                key === 'all' ? (selected ? NAVY : '#FFFFFF') : meta!.background;
              const borderColor =
                key === 'all' ? (selected ? NAVY : '#C9D6EA') : selected ? meta!.color : meta!.border;
              const label = key === 'all' ? t('All') : meta!.label;

              return (
                <TouchableOpacity
                  key={key}
                  activeOpacity={0.85}
                  onPress={() => setFilter(key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${label}, ${counts[key]} ${counts[key] === 1 ? t('task') : t('tasks')}`}
                  style={[
                    styles.chip,
                    {
                      height: s(86),
                      borderRadius: s(12),
                      paddingHorizontal: s(2),
                      backgroundColor: background,
                      borderColor,
                      borderWidth: selected && key !== 'all' ? 1.5 : 1,
                    },
                  ]}
                >
                  <View style={styles.chipTop}>
                    {key === 'all' ? (
                      <ListIcon size={s(28)} color={textColor} />
                    ) : (
                      <StatusIcon status={key} size={s(28)} color={textColor} />
                    )}
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.chipCount,
                        { fontSize: fs(26), lineHeight: fs(32), marginLeft: s(7), color: textColor },
                      ]}
                    >
                      {counts[key]}
                    </Text>
                  </View>
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    style={[
                      styles.chipText,
                      { fontSize: fs(17.5), marginTop: s(2), color: textColor },
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Search, filter, sort */}
          <View style={[styles.searchRow, { marginTop: s(16), paddingBottom: s(6) }]}>
            <View
              style={[
                styles.searchBox,
                { height: s(74), borderRadius: s(14), paddingHorizontal: s(16) },
              ]}
            >
              <SearchIcon size={s(34)} color={BLUE} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t('Search by name, Volunteer ID, location...')}
                placeholderTextColor="#4A607A"
                returnKeyType="search"
                onSubmitEditing={Keyboard.dismiss}
                accessibilityLabel={t('Search tasks')}
                style={[styles.searchInput, { fontSize: fs(23), marginLeft: s(12) }]}
              />
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setSortByDue(value => !value)}
              accessibilityRole="button"
              accessibilityState={{ selected: sortByDue }}
              accessibilityLabel={t('Sort by due date')}
              style={[
                styles.toolButton,
                { width: s(74), height: s(74), borderRadius: s(14), marginLeft: s(8) },
                sortByDue && styles.toolButtonActive,
              ]}
            >
              <SortIcon size={s(33)} color={BLUE} />
            </TouchableOpacity>
          </View>

        </View>
      </View>

      {/* Task list: the only scrolling part of the screen */}
      <ScrollView
        style={styles.list}
        contentContainerStyle={{
          paddingHorizontal: s(22),
          paddingTop: s(14),
          paddingBottom: tabBarHeight + s(24),
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={BLUE} />
        }
      >
          <View>
            {/* Loading state */}
            {loading && !refreshing ? (
              <View style={[styles.emptyState, { paddingVertical: s(60) }]}>
                <ActivityIndicator size="large" color={BLUE} />
                <Text allowFontScaling={false} style={[styles.emptyText, { fontSize: fs(19), marginTop: s(14) }]}>
                  {t('Loading your tasks...')}
                </Text>
              </View>
            ) : error ? (
              /* Error state */
              <View style={[styles.emptyState, { paddingVertical: s(40) }]}>
                <Text allowFontScaling={false} style={[styles.emptyTitle, { fontSize: fs(25) }]}>
                  {t('Could not load tasks')}
                </Text>
                <Text allowFontScaling={false} style={[styles.emptyText, { fontSize: fs(19), marginTop: s(4) }]}>
                  {error}
                </Text>
                <TouchableOpacity
                  onPress={reload}
                  activeOpacity={0.8}
                  style={[styles.retryButton, { marginTop: s(16), borderRadius: s(10), paddingVertical: s(10), paddingHorizontal: s(24) }]}
                >
                  <Text allowFontScaling={false} style={[styles.retryText, { fontSize: fs(19) }]}>
                    {t('Retry')}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : visibleTasks.length === 0 ? (
              <View style={[styles.emptyState, { paddingVertical: s(40) }]}>
                <Text allowFontScaling={false} style={[styles.emptyTitle, { fontSize: fs(25) }]}>
                  {t('No tasks found')}
                </Text>
                <Text allowFontScaling={false} style={[styles.emptyText, { fontSize: fs(19), marginTop: s(4) }]}>
                  {t('Try a different filter or search term.')}
                </Text>
              </View>
            ) : (
              visibleTasks.map((task, index) => (
                <View key={task.id} style={{ marginTop: index === 0 ? 0 : s(12) }}>
                  <TaskCard task={task} onPress={handleTaskPress} />
                </View>
              ))
            )}
          </View>
      </ScrollView>

      {!keyboardVisible && <BottomTabBar active="tasks" />}
    </View>
  );
};

const styles = StyleSheet.create({
  caseChip: { backgroundColor: '#EAF0FB', borderWidth: 1, borderColor: '#D6E1F5' },
  caseChipText: { fontFamily: typography.fonts.semibold, color: NAVY },
  root: {
    flex: 1,
    backgroundColor: '#FAF5EE',
  },
  brandWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityBlock: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  identityLeft: {
    flexShrink: 1,
    alignItems: 'flex-start',
  },
  greetingHello: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  greetingName: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  identityGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  identityDivider: {
    width: 1.5,
    backgroundColor: NAVY,
    opacity: 0.55,
  },
  identityLabel: {
    fontFamily: typography.fonts.medium,
    color: '#0B1F3F',
  },
  identityValue: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  hidden: {
    display: 'none',
  },
  sheet: {
    backgroundColor: 'rgba(250, 252, 255, 0.93)',
  },
  list: {
    flex: 1,
    backgroundColor: 'rgba(250, 252, 255, 0.93)',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleText: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  newTaskButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0B2A5B',
  },
  newTaskText: {
    fontFamily: typography.fonts.medium,
    color: '#FFFFFF',
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  chip: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: typography.fonts.medium,
  },
  chipTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipCount: {
    fontFamily: typography.fonts.bold,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchBox: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1E56A0',
    shadowColor: '#082855',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 0,
    fontFamily: typography.fonts.regular,
    color: NAVY,
  },
  toolButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1E56A0',
    shadowColor: '#082855',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  toolButtonActive: {
    backgroundColor: '#E4EEFB',
    borderColor: BLUE,
  },
  toolText: {
    fontFamily: typography.fonts.medium,
    color: NAVY,
  },
  emptyState: {
    alignItems: 'center',
  },
  emptyTitle: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  emptyText: {
    fontFamily: typography.fonts.regular,
    color: '#4A607A',
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: BLUE,
  },
  retryText: {
    fontFamily: typography.fonts.semibold,
    color: '#FFFFFF',
  },
});
