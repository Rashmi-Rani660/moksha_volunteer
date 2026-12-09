import React, { useCallback, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Polyline, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { AnnouncementBanner } from '../../notifications/components/AnnouncementBanner';
import { NavigationProp } from '../../../navigation/types';
import { BrandLockup, ScenicBackground } from '../../../components/brand';
import { BottomTabBar, useTabBarHeight } from '../../../components/navigation/BottomTabBar';
import { GreetingIdentity } from '../../../components/layout/GreetingIdentity';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { SocialIcon, SocialKey } from '../components/SocialIcons';
import { openAssignments, useAssignments, useRefreshAssignmentsOnFocus } from '../../volunteer/assignmentsStore';
import { ROLE_LABEL } from '../../volunteer/screens/AssignmentsScreen';
import { formatDate, formatTime } from '../../tasks/data';
import { useTeamConversations } from '../../messages/teamChat';
import {
  fetchMyNotifications,
  useUnreadCount,
  ApiNotificationItem,
} from '../../notifications/services/notificationApiService';

type TileIcon = 'tasks' | 'family' | 'messages' | 'contacts' | 'calls' | 'schedule' | 'media' | 'notifications' | 'profile';

interface QuickAction {
  id: string;
  title: string;
  icon: TileIcon;
}

const QUICK_ACTIONS: QuickAction[] = [
  // A volunteer's work: the cases the office assigned them (tasks are for staff only)
  { id: 'assignments', title: 'My Assignments', icon: 'tasks' },
  { id: 'family', title: 'Staff Support', icon: 'family' },
  // Team chat and the staff / volunteer list, here for now (they open without a case).
  { id: 'messages', title: 'Messages', icon: 'messages' },
  { id: 'contacts', title: 'Contacts', icon: 'contacts' },
  // Team audio calls: call history and call recordings (here for now)
  { id: 'teamcalls', title: 'Audio Calls', icon: 'calls' },
  { id: 'profile', title: 'My Profile', icon: 'profile' },
];

const SOCIAL_LINKS: Array<{ key: SocialKey; label: string; url: string }> = [
  { key: 'instagram', label: 'Instagram', url: 'https://www.instagram.com' },
  { key: 'facebook', label: 'Facebook', url: 'https://www.facebook.com' },
  { key: 'youtube', label: 'YouTube', url: 'https://www.youtube.com' },
  { key: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com' },
  { key: 'whatsapp', label: 'WhatsApp', url: 'https://www.whatsapp.com' },
];

const NAVY = '#082855';

const Chevron: React.FC<{ size: number; color?: string; stroke?: number }> = ({
  size,
  color = NAVY,
  stroke = 2.6,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 18l6-6-6-6"
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'Home'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  // Keep the logo clear of the status bar / camera cut-out.
  const logoTop = Math.max(s(40.5), insets.top + 4);

  const tabBarHeight = useTabBarHeight();

  // Numbers on the screen are calculated, never typed in.
  const { items: assignments } = useAssignments();
  useRefreshAssignmentsOnFocus();
  const open = openAssignments(assignments);
  // New ones waiting for the volunteer's Accept / Decline
  const waiting = open.filter(a => a.status === 'ASSIGNED').length;
  const latestAssignment = open[0];
  const latestAt = latestAssignment ? new Date(latestAssignment.case?.scheduledAt ?? latestAssignment.createdAt).getTime() : NaN;

  const unreadCount = useUnreadCount();
  const [latestAlert, setLatestAlert] = useState<ApiNotificationItem | null>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetchMyNotifications({ limit: 5 });
      if (res.items && res.items.length > 0) {
        setLatestAlert(res.items[0]);
      } else {
        setLatestAlert(null);
      }
    } catch {
      // Keep existing state if offline
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications]),
  );

  const unreadMessages = useTeamConversations().reduce((sum, item) => sum + item.unread, 0);
  const tileBadges: Record<string, number> = { assignments: waiting, notifications: unreadCount, messages: unreadMessages };

  const handleTilePress = (action: QuickAction) => {
    if (action.id === 'assignments') {
      navigation.navigate('Assignments');
      return;
    }
    if (action.id === 'family') {
      navigation.navigate('FamilySupport');
      return;
    }
    if (action.id === 'messages') {
      navigation.navigate('Messages');
      return;
    }
    if (action.id === 'contacts') {
      navigation.navigate('FamilyContacts');
      return;
    }
    if (action.id === 'teamcalls') {
      navigation.navigate('TeamCallHistory');
      return;
    }
    if (action.id === 'schedule') {
      navigation.navigate('Schedule');
      return;
    }
    if (action.id === 'notifications') {
      navigation.navigate('Notifications');
      return;
    }
    if (action.id === 'profile') {
      navigation.navigate('Profile');
      return;
    }
  };

  const handleLatestTaskPress = () => {
    if (latestAssignment) {
      navigation.navigate('AssignmentDetail', { assignmentId: latestAssignment._id });
    }
  };

  const handleAnnouncementPress = () => {
    navigation.navigate('Notifications');
  };

  const handleSocialPress = (url: string) => {
    Linking.openURL(url).catch(() => Alert.alert(t('Unable to open link')));
  };

  const renderIcon = (type: TileIcon, size = 20) => {
    const common = {
      stroke: '#FFFFFF',
      strokeWidth: 1.8,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    } as const;

    switch (type) {
      case 'tasks':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M9 3.5h6a1 1 0 0 1 1 1V6H8V4.5a1 1 0 0 1 1-1z" {...common} />
            <Path
              d="M8 5H6.5A1.5 1.5 0 0 0 5 6.5v13A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 17.5 5H16"
              {...common}
            />
            <Polyline points="8.2 11.2 9.2 12.2 11 10.2" {...common} />
            <Line x1="13" y1="11.4" x2="16" y2="11.4" {...common} />
            <Polyline points="8.2 16.2 9.2 17.2 11 15.2" {...common} />
            <Line x1="13" y1="16.4" x2="16" y2="16.4" {...common} />
          </Svg>
        );
      case 'family':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx="12" cy="7.6" r="2.7" {...common} />
            <Path d="M7.4 19v-1.3a3.6 3.6 0 0 1 3.6-3.6h2a3.6 3.6 0 0 1 3.6 3.6V19" {...common} />
            <Circle cx="5" cy="10" r="2" {...common} />
            <Path d="M1.6 18.4v-.8a2.8 2.8 0 0 1 2.8-2.8h.6" {...common} />
            <Circle cx="19" cy="10" r="2" {...common} />
            <Path d="M22.4 18.4v-.8a2.8 2.8 0 0 0-2.8-2.8H19" {...common} />
          </Svg>
        );
      case 'messages':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-4.2 3.5c-.3.3-.8 0-.8-.4V5.5z" {...common} />
            <Line x1="8" y1="8.6" x2="16" y2="8.6" {...common} />
            <Line x1="8" y1="12" x2="13.5" y2="12" {...common} />
          </Svg>
        );
      case 'contacts':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="4" y="3" width="15" height="18" rx="2" {...common} />
            <Circle cx="11.5" cy="10" r="2.6" {...common} />
            <Path d="M7.5 17a4 4 0 0 1 8 0" {...common} />
            <Line x1="19" y1="7" x2="21" y2="7" {...common} />
            <Line x1="19" y1="12" x2="21" y2="12" {...common} />
          </Svg>
        );
      case 'calls':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
              d="M21 16.4v2.9a1.9 1.9 0 0 1-2.1 1.9 18.8 18.8 0 0 1-8.2-2.9 18.5 18.5 0 0 1-5.7-5.7A18.8 18.8 0 0 1 2.1 4.3 1.9 1.9 0 0 1 4 2.2h2.9a1.9 1.9 0 0 1 1.9 1.6c.1.9.4 1.8.7 2.7a1.9 1.9 0 0 1-.4 2L7.8 9.7a15.2 15.2 0 0 0 5.7 5.7l1.2-1.2a1.9 1.9 0 0 1 2-.4c.9.3 1.8.6 2.7.7a1.9 1.9 0 0 1 1.6 1.9z"
              {...common}
            />
            <Path d="M15 3.5a5.5 5.5 0 0 1 5.5 5.5" {...common} />
            <Path d="M15 7a2 2 0 0 1 2 2" {...common} />
          </Svg>
        );
      case 'schedule':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="3" y="4.5" width="18" height="16.5" rx="2.5" {...common} />
            <Line x1="8" y1="2.5" x2="8" y2="6.5" {...common} />
            <Line x1="16" y1="2.5" x2="16" y2="6.5" {...common} />
            <Line x1="3" y1="10" x2="21" y2="10" {...common} />
            <Circle cx="8" cy="14" r="1" fill="#FFFFFF" />
            <Circle cx="12" cy="14" r="1" fill="#FFFFFF" />
            <Circle cx="16" cy="14" r="1" fill="#FFFFFF" />
            <Circle cx="8" cy="17.5" r="1" fill="#FFFFFF" />
            <Circle cx="12" cy="17.5" r="1" fill="#FFFFFF" />
          </Svg>
        );
      case 'media':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="2.5" y="4" width="19" height="15" rx="2.5" {...common} />
            <Circle cx="8" cy="9" r="1.5" {...common} />
            <Path d="M3 16.5l4.6-4.4 3.4 3.2" {...common} />
            <Rect x="12.5" y="12" width="9.5" height="8.5" rx="1.6" fill="#0B2A5B" {...common} />
            <Path d="M16 14.4v3.7l3-1.85z" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={0.8} strokeLinejoin="round" />
          </Svg>
        );
      case 'notifications':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
              d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"
              {...common}
            />
          </Svg>
        );
      case 'profile':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx="12" cy="8" r="4" {...common} />
            <Path d="M4.5 21v-1.5a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5V21" {...common} />
          </Svg>
        );
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      {/* Scenic Ganga Ghats Sunrise Wallpaper */}
      <ScenicBackground variant="home" />

      {/* Header: notifications (right) */}
      <TouchableOpacity
        hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
        onPress={() => navigation.navigate('Notifications')}
        accessibilityRole="button"
        accessibilityLabel={t('View notifications')}
        style={[styles.headerButton, { right: s(740 - 706), top: s(96) }]}
      >
        <Svg width={s(40)} height={s(42)} viewBox="0 0 24 25" fill="none">
          <Path
            d="M18 10A6 6 0 0 0 6 10c0 7-3 9-3 9h18s-3-2-3-9M13.73 23a2 2 0 0 1-3.46 0"
            stroke="#082855"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {unreadCount > 0 && <Circle cx="18.6" cy="4.4" r="3.2" fill="#EF4444" />}
        </Svg>
      </TouchableOpacity>

      {/* Fixed header: logo and greeting stay in place while the cards below scroll */}
      <View style={{ paddingTop: logoTop }}>
        {/* Brand Lockup with Logo and Taglines */}
        <View style={styles.brandWrapper}>
          <BrandLockup
            logoWidth={135}
            showGlow={true}
            compact={true}
            boldTrust={true}
            boldEnglish={true}
            metrics={{
              trustSize: 9,
              trustGap: 0,
              dividerWidth: 108,
              dividerGapTop: -0.5,
              dividerGapBottom: 5,
              taglineSize: 13.8,
              englishSize: 11,
              englishGap: 0,
            }}
          />
        </View>

        {/* User Greeting Block */}
        <View style={{ marginTop: s(48) }}>
          {/* White glow: the photo fades to white behind the greeting and melts into the cards */}
          <View style={[StyleSheet.absoluteFill, { top: s(-60) }]} pointerEvents="none">
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="greetingGlow" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
                  <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0.55} />
                  <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.93} />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#greetingGlow)" />
            </Svg>
          </View>
          <View style={[styles.greetingContainer, { paddingLeft: s(40), paddingRight: s(20), paddingBottom: s(16) }]}>
            <GreetingIdentity />
          </View>
        </View>

      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Dashboard sheet rising over the river */}
        <View
          style={[
            styles.dashboardSheet,
            {
              paddingHorizontal: s(25),
              paddingTop: s(22),
              paddingBottom: tabBarHeight + s(24),
            },
          ]}
        >
          {/* Urgent / important announcements not read yet */}
          <AnnouncementBanner />

          {/* Quick Action cards (3 columns) */}
          <View style={styles.gridContainer}>
            {QUICK_ACTIONS.map(action => {
              const badgeCount = tileBadges[action.id] ?? 0;
              return (
                <TouchableOpacity
                  key={action.id}
                  activeOpacity={0.82}
                  onPress={() => handleTilePress(action)}
                  style={[
                    styles.tileCard,
                    {
                      height: s(178),
                      borderRadius: s(16),
                      marginBottom: s(12),
                      paddingTop: s(19),
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={t(action.title)}
                >
                  {/* Navy icon badge with gold ring */}
                  <View
                    style={[
                      styles.tileIconCircle,
                      { width: s(84), height: s(84), borderRadius: s(42) },
                    ]}
                  >
                    {renderIcon(action.icon, s(38))}
                    {badgeCount > 0 && (
                      <View
                        style={[
                          styles.tileBadge,
                          { width: s(32), height: s(32), borderRadius: s(16), right: s(-10), top: s(-8) },
                        ]}
                      >
                        <Text allowFontScaling={false} style={[styles.tileBadgeText, { fontSize: fs(18) }]}>
                          {badgeCount}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={[styles.tileTitleRow, { marginTop: s(12) }]}>
                    <Text
                      allowFontScaling={false}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                      style={[
                        styles.tileTitle,
                        {
                          // Long titles ("My Assignments") step down, then shrink to fit: never cut or wrapped.
                          fontSize: fs(t(action.title).length > 12 ? 19 : 22),
                          lineHeight: fs(28),
                          paddingHorizontal: s(24),
                        },
                      ]}
                    >
                      {t(action.title)}
                    </Text>
                    <View style={[styles.tileChevronWrap, { right: s(12) }]}>
                      <Chevron size={s(22)} />
                    </View>
                  </View>

                </TouchableOpacity>
              );
            })}
          </View>

          {/* Latest Assignment Card: the one to answer / do next */}
          {latestAssignment ? (
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={handleLatestTaskPress}
            style={[
              styles.latestTaskCard,
              { marginTop: s(2), borderRadius: s(16), paddingHorizontal: s(16), paddingVertical: s(12), minHeight: s(108) },
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('Latest Assignment')}
          >
            <View
              style={[
                styles.latestTaskIcon,
                { width: s(80), height: s(80), borderRadius: s(40) },
              ]}
            >
              {renderIcon('tasks', s(40))}
            </View>
            <View style={[styles.latestTaskBody, { marginLeft: s(22), marginRight: s(10) }]}>
              <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.cardTitle, { fontSize: fs(23.5), lineHeight: fs(30) }]}>
                {t('Latest Assignment')}
              </Text>
              <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.latestTaskText, { fontSize: fs(19.5), lineHeight: fs(25) }]}>
                {`${latestAssignment.case?.caseId ?? t('Case')}  •  ${t(ROLE_LABEL[latestAssignment.role] ?? latestAssignment.role)}`}
                {latestAssignment.status === 'ASSIGNED' ? `  •  ${t('New')}` : ''}
              </Text>
              <View style={styles.latestTaskMeta}>
                <Svg width={s(20)} height={s(20)} viewBox="0 0 24 24" fill="none">
                  <Rect x="3" y="4.5" width="18" height="16.5" rx="2.5" stroke="#1E56A0" strokeWidth={2} />
                  <Line x1="3" y1="10" x2="21" y2="10" stroke="#1E56A0" strokeWidth={2} />
                  <Line x1="8" y1="2.5" x2="8" y2="6.5" stroke="#1E56A0" strokeWidth={2} strokeLinecap="round" />
                  <Line x1="16" y1="2.5" x2="16" y2="6.5" stroke="#1E56A0" strokeWidth={2} strokeLinecap="round" />
                </Svg>
                <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.latestTaskMetaText, { fontSize: fs(18), marginLeft: s(8), flexShrink: 1 }]}>
                  {Number.isNaN(latestAt) ? '-' : `${formatDate(latestAt)}  |  ${formatTime(latestAt)}`}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.viewAllPill,
                { height: s(46), borderRadius: s(23), paddingHorizontal: s(20) },
              ]}
            >
              <Text allowFontScaling={false} style={[styles.viewAllText, { fontSize: fs(19) }]}>
                {t('View All')}
              </Text>
              <View style={{ marginLeft: s(6) }}>
                <Chevron size={s(20)} />
              </View>
            </View>
          </TouchableOpacity>
          ) : null}

          {/* Latest Alert Card */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={handleAnnouncementPress}
            style={[
              styles.infoCard,
              {
                marginTop: s(12),
                borderRadius: s(16),
                paddingHorizontal: s(26),
                paddingTop: s(14),
                paddingBottom: s(14),
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('Notifications')}
          >
            <View style={[styles.cardHeaderRow, { height: s(36) }]}>
              <View style={styles.cardHeaderLeft}>
                {/* Megaphone icon */}
                <Svg width={s(38)} height={s(32)} viewBox="0 0 38 32" fill="none">
                  <Path d="M5 11h6L25 3v26L11 21H5a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z" fill="#F59E0B" />
                  <Path d="M12 21l2.5 8h-4.5L7.5 21" fill="#D97706" />
                  <Path
                    d="M30 10a8 8 0 0 1 0 12M33.5 6a13 13 0 0 1 0 20"
                    stroke="#D97706"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                  />
                </Svg>
                <Text allowFontScaling={false} style={[styles.cardTitle, { fontSize: fs(23.5), marginLeft: s(14) }]}>
                  {t('Notifications')}
                </Text>
              </View>

              <View style={styles.viewAllRow}>
                <Text allowFontScaling={false} style={[styles.viewAllLink, { fontSize: fs(19) }]}>
                  {t('View All')}
                </Text>
                <View style={{ marginLeft: s(6) }}>
                  <Chevron size={s(22)} color="#1E56A0" />
                </View>
              </View>
            </View>

            <View style={[styles.announcementBodyRow, { marginTop: s(6), marginLeft: s(60) }]}>
              <View
                style={[
                  styles.announcementBullet,
                  { width: s(12), height: s(12), borderRadius: s(6), marginTop: s(8), marginRight: s(12) },
                ]}
              />
              <Text
                allowFontScaling={false}
                style={[styles.announcementText, { fontSize: fs(19.5), lineHeight: fs(25) }]}
              >
                {latestAlert ? latestAlert.title : t('No new alerts')}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Follow Moksha Voyage */}
          <View
            style={[
              styles.infoCard,
              {
                marginTop: s(12),
                borderRadius: s(16),
                paddingHorizontal: s(20),
                paddingTop: s(14),
                paddingBottom: s(12),
              },
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <View>
                <Text allowFontScaling={false} style={[styles.cardTitle, { fontSize: fs(23.5), lineHeight: fs(30) }]}>
                  {t('Follow Moksha Voyage')}
                </Text>
                <Text allowFontScaling={false} style={[styles.followSubtitle, { fontSize: fs(17), lineHeight: fs(22) }]}>
                  {t('Stay connected for updates, stories and services')}
                </Text>
              </View>
            </View>

            <View style={[styles.socialRow, { marginTop: s(10) }]}>
              {SOCIAL_LINKS.map((item, index) => (
                <TouchableOpacity
                  key={item.key}
                  activeOpacity={0.8}
                  onPress={() => handleSocialPress(item.url)}
                  style={[
                    styles.socialItem,
                    index < SOCIAL_LINKS.length - 1 && styles.socialItemDivider,
                  ]}
                  accessibilityRole="link"
                  accessibilityLabel={item.label}
                >
                  <SocialIcon name={item.key} size={s(50)} />
                  <Text allowFontScaling={false} style={[styles.socialLabel, { fontSize: fs(15.5), marginTop: s(4) }]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      <BottomTabBar active="home" />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF5EE',
  },
  headerButton: {
    position: 'absolute',
    zIndex: 999,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  brandWrapper: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greetingContainer: {
    alignItems: 'stretch',
  },
  greetingHello: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  greetingName: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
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
  dashboardSheet: {
    flexGrow: 1,
    backgroundColor: 'rgba(250, 252, 255, 0.93)',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  tileCard: {
    width: '32.2%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4EAF3',
    alignItems: 'center',
    justifyContent: 'flex-start',
    shadowColor: NAVY,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2,
  },
  tileIconCircle: {
    backgroundColor: '#0B2A5B',
    borderWidth: 2,
    borderColor: '#C9731F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileBadge: {
    position: 'absolute',
    backgroundColor: '#E53935',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileBadgeText: {
    fontFamily: typography.fonts.bold,
    color: '#FFFFFF',
  },
  tileTitleRow: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: {
    width: '100%',
    fontFamily: typography.fonts.bold,
    color: NAVY,
    textAlign: 'center',
  },
  tileChevronWrap: {
    position: 'absolute',
  },
  latestTaskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF6E6',
    borderWidth: 1.2,
    borderColor: '#F2E0B2',
  },
  latestTaskIcon: {
    backgroundColor: '#B8761F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  latestTaskBody: {
    flex: 1,
  },
  latestTaskText: {
    fontFamily: typography.fonts.regular,
    color: '#1F2D45',
  },
  latestTaskMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  latestTaskMetaText: {
    fontFamily: typography.fonts.regular,
    color: '#1E56A0',
  },
  viewAllPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FCE9B8',
    borderWidth: 1,
    borderColor: '#F0D78C',
  },
  viewAllText: {
    fontFamily: typography.fonts.semibold,
    color: NAVY,
  },
  infoCard: {
    backgroundColor: 'rgba(231, 240, 251, 0.95)',
    borderWidth: 1,
    borderColor: '#D5E3F5',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    fontFamily: typography.fonts.bold,
    color: NAVY,
  },
  viewAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewAllLink: {
    fontFamily: typography.fonts.semibold,
    color: '#1E56A0',
  },
  announcementBodyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  announcementBullet: {
    backgroundColor: '#F59E0B',
  },
  announcementText: {
    flex: 1,
    fontFamily: typography.fonts.regular,
    color: '#1F2D45',
  },
  followSubtitle: {
    fontFamily: typography.fonts.regular,
    color: '#4B5A73',
  },
  socialRow: {
    flexDirection: 'row',
  },
  socialItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  socialItemDivider: {
    borderRightWidth: 1,
    borderRightColor: '#CBD8EA',
  },
  socialLabel: {
    fontFamily: typography.fonts.medium,
    color: NAVY,
  },
});
