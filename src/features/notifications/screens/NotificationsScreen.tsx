import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ScenicBackground } from '../../../components/brand';
import { GoldenDivider } from '../../../components/layout/GoldenDivider';
import { TabBrandLockup } from '../../../components/layout/TabBrandLockup';
import { GreetingBlock } from '../../../components/layout/GreetingBlock';
import { ScreenHeaderBar } from '../../../components/layout/ScreenHeaderBar';
import { BottomTabBar, useTabBarHeight } from '../../../components/navigation/BottomTabBar';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { formatDate, formatTime } from '../../tasks/data';
import {
  ChevronRightIcon,
  ClockIcon,
  FileTextIcon,
  MessageIcon,
  RefreshIcon,
  TaskKindIcon,
} from '../../tasks/components/TaskIcons';
import {
  NOTIFICATION_THEME,
  NotificationCategory,
  NotificationItem,
  NotificationType,
} from '../data';
import {
  fetchMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  ApiNotificationItem,
  ApiNotificationCounts,
} from '../services/notificationApiService';

const NAVY = '#082855';
const BLUE = '#1E56A0';
const BODY = '#3C4F6B';

type FilterKey = 'all' | NotificationCategory;

const FILTERS: FilterKey[] = ['all', 'tasks', 'messages', 'system'];

const FILTER_LABEL: Record<FilterKey, string> = {
  all: 'All',
  tasks: 'Tasks',
  messages: 'Messages',
  system: 'System',
};

const BellIcon: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const GearIcon: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={2} />
    <Path
      d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const FilterTabIcon: React.FC<{ filter: FilterKey; size: number; color: string }> = ({
  filter,
  size,
  color,
}) => {
  switch (filter) {
    case 'all':
      return <BellIcon size={size} color={color} />;
    case 'tasks':
      return <FileTextIcon size={size} color={color} />;
    case 'messages':
      return <MessageIcon size={size} color={color} />;
    case 'system':
      return <GearIcon size={size} color={color} />;
  }
};

const TypeIcon: React.FC<{ type: NotificationType; size: number; color: string }> = ({
  type,
  size,
  color,
}) => {
  switch (type) {
    case 'approved':
    case 'completed':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx="12" cy="12" r="10" fill={color} />
          <Path d="M7 12.5l3.5 3.5L17 9" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'resubmitted':
      return <RefreshIcon size={size} color={color} />;
    case 'changes':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx="12" cy="12" r="10" fill={color} />
          <Path d="M12 7v6" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" />
          <Circle cx="12" cy="16.8" r="1.4" fill="#FFFFFF" />
        </Svg>
      );
    case 'assigned':
      return <FileTextIcon size={size} color={color} />;
    case 'deadline':
      return <ClockIcon size={size} color={color} />;
    case 'comment':
      return <MessageIcon size={size} color={color} />;
  }
};

const KIND_BY_TASK: Record<string, React.ComponentProps<typeof TaskKindIcon>['kind']> = {
  'Cremation Process': 'cremation',
  'Transportation to Ghat': 'logistics',
  'Preparation & Verification': 'checklist',
  'Record & Evidence': 'document',
  'Asthi Visarjan': 'completion',
};

/** Convert backend ApiNotificationItem to the local NotificationItem shape. */
function apiToNotification(api: ApiNotificationItem): NotificationItem {
  return {
    id: api.id,
    type: api.type as NotificationType,
    category: api.category as NotificationCategory,
    title: api.title,
    message: api.message,
    task: api.task,
    caseId: api.caseId,
    location: api.location,
    badge: api.badge,
    at: api.at,
    unread: api.unread,
    taskRef: api.taskRef,
  };
}

const DEFAULT_COUNTS: ApiNotificationCounts = { all: 0, tasks: 0, messages: 0, system: 0 };

export const NotificationsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'Notifications'>>();
  const { s, fst: fs, height } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const logoTop = Math.max(s(24), insets.top + 4);

  const [filter, setFilter] = useState<FilterKey>('all');
  // Live API state
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [counts, setCounts] = useState<ApiNotificationCounts>(DEFAULT_COUNTS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async (category?: string) => {
    try {
      setError(null);
      const result = await fetchMyNotifications({ category: category ?? filter });
      setItems(result.items.map(apiToNotification));
      setCounts(result.counts);
    } catch (err: any) {
      setError(err?.message ?? 'Failed to load notifications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => {
    setLoading(true);
    loadNotifications(filter);
  }, [filter, loadNotifications]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadNotifications(filter);
  };

  const handlePress = async (item: NotificationItem) => {
    // Mark as read on backend (fire and forget)
    if (item.unread) {
      setItems(prev => prev.map(n => n.id === item.id ? { ...n, unread: false } : n));
      setCounts(prev => ({ ...prev, all: Math.max(0, prev.all) }));
      try { await markNotificationRead(item.id); } catch { /* keep local */ }
    }
    if (item.taskRef) {
      navigation.navigate('TaskDetails', { taskId: item.taskRef });
    } else {
      navigation.navigate('Tasks');
    }
  };

  const handleMarkAllRead = async () => {
    setItems(prev => prev.map(n => ({ ...n, unread: false })));
    try { await markAllNotificationsRead(); } catch { /* keep local */ }
  };

  const visible = useMemo(
    () => items.filter(item => filter === 'all' || item.category === filter),
    [items, filter],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <ScenicBackground variant="home" photoOffsetY={Math.round(height * 0.08)} />

      <View style={{ paddingTop: logoTop, alignItems: 'center' }}>
        <TabBrandLockup />
      </View>

      <ScreenHeaderBar title={t('Notifications')} subtitle={t('Stay Updated • Stay Connected')} />

      <GreetingBlock />
      <GoldenDivider />

      {/* White sheet */}
      <View style={[styles.sheet, { borderTopLeftRadius: s(28), borderTopRightRadius: s(28) }]}>
        {/* Filter tabs + Mark All Read */}
        <View style={{ paddingHorizontal: s(18), paddingTop: s(18) }}>
          <View style={[styles.tabRow, { columnGap: s(8) }]}>
            {FILTERS.map(key => {
              const selected = filter === key;
              const color = selected ? '#FFFFFF' : NAVY;
              return (
                <TouchableOpacity
                  key={key}
                  activeOpacity={0.85}
                  onPress={() => setFilter(key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${t(FILTER_LABEL[key])}, ${counts[key]}`}
                  style={[
                    styles.tab,
                    {
                      height: s(84),
                      borderRadius: s(16),
                      backgroundColor: selected ? NAVY : '#F1F5FD',
                      borderColor: selected ? NAVY : '#D6E1F5',
                    },
                  ]}
                >
                  <View style={styles.tabTop}>
                    <FilterTabIcon filter={key} size={s(28)} color={color} />
                    <View
                      style={[
                        styles.countBadge,
                        {
                          minWidth: s(34),
                          height: s(30),
                          borderRadius: s(15),
                          marginLeft: s(8),
                          backgroundColor: selected ? '#FFFFFF' : '#DDE8FA',
                        },
                      ]}
                    >
                      <Text
                        allowFontScaling={false}
                        style={[styles.countText, { fontSize: fs(20), lineHeight: fs(26), color: selected ? NAVY : BLUE }]}
                      >
                        {counts[key] ?? 0}
                      </Text>
                    </View>
                  </View>
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                    style={[styles.tabText, { fontSize: fs(19), marginTop: s(2), color }]}
                  >
                    {t(FILTER_LABEL[key])}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Mark All Read */}
          {items.some(n => n.unread) && (
            <TouchableOpacity
              onPress={handleMarkAllRead}
              activeOpacity={0.8}
              style={[styles.markAllRow, { marginTop: s(10), borderRadius: s(8), paddingVertical: s(8), paddingHorizontal: s(14) }]}
            >
              <Text allowFontScaling={false} style={[styles.markAllText, { fontSize: fs(18) }]}>
                {t('Mark All as Read')}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: s(18),
            paddingTop: s(16),
            paddingBottom: tabBarHeight + s(24),
          }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={BLUE} />
          }
        >
          {loading && !refreshing ? (
            <View style={{ alignItems: 'center', paddingVertical: s(60) }}>
              <ActivityIndicator size="large" color={BLUE} />
              <Text allowFontScaling={false} style={[styles.emptyText, { fontSize: fs(19), marginTop: s(14) }]}>
                {t('Loading notifications...')}
              </Text>
            </View>
          ) : error ? (
            <View style={{ alignItems: 'center', paddingVertical: s(48) }}>
              <Text allowFontScaling={false} style={[styles.emptyTitle, { fontSize: fs(25) }]}>
                {t('Could not load notifications')}
              </Text>
              <TouchableOpacity onPress={handleRefresh} activeOpacity={0.8} style={[styles.retryButton, { marginTop: s(16), borderRadius: s(10), paddingVertical: s(10), paddingHorizontal: s(24) }]}>
                <Text allowFontScaling={false} style={[styles.retryText, { fontSize: fs(18) }]}>{t('Retry')}</Text>
              </TouchableOpacity>
            </View>
          ) : visible.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: s(48) }}>
              <Text allowFontScaling={false} style={[styles.emptyTitle, { fontSize: fs(25) }]}>
                {t('No notifications')}
              </Text>
              <Text allowFontScaling={false} style={[styles.emptyText, { fontSize: fs(19), marginTop: s(4) }]}>
                {t('You are all caught up in this category.')}
              </Text>
            </View>
          ) : (
            visible.map((item, index) => {
              const theme = NOTIFICATION_THEME[item.type];
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.85}
                  onPress={() => handlePress(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t(item.title)}. ${t(item.message)}`}
                  style={[
                    styles.card,
                    {
                      marginTop: index === 0 ? 0 : s(12),
                      paddingVertical: s(14),
                      paddingLeft: s(10),
                      paddingRight: s(8),
                      borderRadius: s(18),
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  {item.unread ? <View style={[styles.unreadDot, { width: s(16), height: s(16), borderRadius: s(8), top: s(8), left: s(6) }]} /> : null}
                  <View
                    style={[
                      styles.iconCircle,
                      { width: s(66), height: s(66), borderRadius: s(33), backgroundColor: theme.iconBackground },
                    ]}
                  >
                    <TypeIcon type={item.type} size={s(36)} color={theme.color} />
                  </View>

                  <View style={[styles.cardMain, { marginLeft: s(10) }]}>
                    <Text
                      allowFontScaling={false}
                      numberOfLines={2}
                      style={[styles.cardTitle, { fontSize: fs(26), lineHeight: fs(32) }]}
                    >
                      {t(item.title)}
                    </Text>
                    <Text
                      allowFontScaling={false}
                      numberOfLines={3}
                      style={[styles.cardMessage, { fontSize: fs(20), lineHeight: fs(26) }]}
                    >
                      {t(item.message)}
                    </Text>
                    <View style={[styles.taskRow, { marginTop: s(8) }]}>
                      <View
                        style={[
                          styles.thumb,
                          { width: s(78), height: s(62), borderRadius: s(10), backgroundColor: theme.iconBackground },
                        ]}
                      >
                        <TaskKindIcon kind={KIND_BY_TASK[item.task] ?? 'document'} size={s(34)} color={theme.color} />
                      </View>
                      <View style={[styles.taskText, { marginLeft: s(10) }]}>
                        <Text
                          allowFontScaling={false}
                          numberOfLines={1}
                          style={[styles.taskName, { fontSize: fs(22), lineHeight: fs(28) }]}
                        >
                          {t(item.task)}
                        </Text>
                        <Text
                          allowFontScaling={false}
                          numberOfLines={1}
                          style={[styles.taskMeta, { fontSize: fs(19), lineHeight: fs(25) }]}
                        >
                          {t('Case ID')}: <Text style={styles.caseId}>{item.caseId}</Text>
                        </Text>
                        <Text
                          allowFontScaling={false}
                          numberOfLines={1}
                          style={[styles.taskMeta, { fontSize: fs(19), lineHeight: fs(25) }]}
                        >
                          {t(item.location)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={[styles.cardSide, { marginLeft: s(8) }]}>
                    <View
                      style={[
                        styles.pill,
                        {
                          marginTop: s(4),
                          paddingHorizontal: s(12),
                          height: s(40),
                          borderRadius: s(20),
                          backgroundColor: theme.badgeBackground,
                        },
                      ]}
                    >
                      <Text
                        allowFontScaling={false}
                        numberOfLines={1}
                        style={[styles.pillText, { fontSize: fs(19), color: theme.color }]}
                      >
                        {t(item.badge)}
                      </Text>
                    </View>
                    <Text
                      allowFontScaling={false}
                      style={[styles.when, { fontSize: fs(19), lineHeight: fs(25), marginTop: s(10) }]}
                    >
                      {formatDate(item.at)}
                    </Text>
                    <Text allowFontScaling={false} style={[styles.when, { fontSize: fs(19), lineHeight: fs(25) }]}>
                      {formatTime(item.at)}
                    </Text>
                  </View>

                  <View style={{ alignSelf: 'center', marginLeft: s(4) }}>
                    <ChevronRightIcon size={s(26)} color={NAVY} />
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      </View>

      <BottomTabBar active="notifications" />
    </View>
  );
};

const styles = StyleSheet.create({
  unreadDot: { position: 'absolute', backgroundColor: '#D32F2F', zIndex: 2, borderWidth: 2, borderColor: '#FFFFFF' },
  root: { flex: 1, backgroundColor: '#FAF5EE' },
  sheet: { flex: 1, backgroundColor: '#FFFFFF' },
  tabRow: { flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  tabTop: { flexDirection: 'row', alignItems: 'center' },
  countBadge: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  countText: { fontFamily: typography.fonts.bold },
  tabText: { maxWidth: '100%', fontFamily: typography.fonts.semibold },
  markAllRow: { backgroundColor: '#EEF4FC', alignSelf: 'flex-end' },
  markAllText: { fontFamily: typography.fonts.medium, color: BLUE },
  card: { flexDirection: 'row', alignItems: 'flex-start', borderWidth: 1 },
  iconCircle: { alignItems: 'center', justifyContent: 'center' },
  cardMain: { flex: 1 },
  cardTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  cardMessage: { fontFamily: typography.fonts.regular, color: BODY },
  taskRow: { flexDirection: 'row', alignItems: 'center' },
  thumb: { alignItems: 'center', justifyContent: 'center' },
  taskText: { flex: 1 },
  taskName: { fontFamily: typography.fonts.bold, color: NAVY },
  taskMeta: { fontFamily: typography.fonts.regular, color: BODY },
  caseId: { fontFamily: typography.fonts.medium, color: BLUE },
  cardSide: { alignItems: 'flex-end' },
  pill: { alignItems: 'center', justifyContent: 'center' },
  pillText: { fontFamily: typography.fonts.semibold },
  when: { fontFamily: typography.fonts.regular, color: BODY, textAlign: 'right' },
  emptyTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  emptyText: { fontFamily: typography.fonts.regular, color: BODY, textAlign: 'center' },
  retryButton: { backgroundColor: BLUE },
  retryText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
});
