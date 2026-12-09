import React, { useCallback } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useDesignScale } from '../../theme/responsive';
import { useT } from '../../i18n';
import { typography } from '../../theme/typography';
import { useUnreadCount } from '../../features/notifications/services/notificationApiService';

export type TabKey = 'home' | 'tasks' | 'schedule' | 'notifications' | 'profile';

export const TAB_LABELS: Record<TabKey, string> = {
  home: 'Home',
  // A volunteer's work is assignments (the key stays 'tasks')
  tasks: 'Assignments',
  schedule: 'Schedule',
  notifications: 'Notifications',
  profile: 'Profile',
};

const TAB_KEYS: TabKey[] = ['home', 'tasks', 'schedule', 'notifications', 'profile'];

const TAB_BAR_NAVY = '#0A2A5E';
const TAB_BAR_GOLD = '#D9A93A';
const ACTIVE_COLOR = '#F5A623';

/** Height of the bar, including the system navigation bar it sits above. */
export const useTabBarHeight = () => {
  const { s } = useDesignScale();
  const insets = useSafeAreaInsets();
  return s(100) + insets.bottom;
};

/** Switches between the main screens. */
export const useTabNavigation = (active: TabKey, onActivePress?: () => void) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return useCallback(
    (key: TabKey) => {
      if (key === active) {
        onActivePress?.();
        return;
      }
      if (key === 'home') {
        navigation.popTo('Home');
      } else if (key === 'tasks') {
        navigation.navigate('Assignments');
      } else if (key === 'notifications') {
        navigation.navigate('Notifications');
      } else if (key === 'schedule') {
        navigation.navigate('Schedule');
      } else {
        navigation.navigate('Profile');
      }
    },
    [active, navigation, onActivePress],
  );
};

const renderTabIcon = (key: TabKey, active: boolean, color: string, size: number) => {
  const common = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;

  switch (key) {
    case 'home':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M3 10.2L12 3l9 7.2V20a1 1 0 0 1-1 1h-5v-6.5H9V21H4a1 1 0 0 1-1-1z"
            fill={active ? color : 'none'}
            stroke={color}
            strokeWidth={active ? 1.4 : 1.8}
            strokeLinejoin="round"
          />
        </Svg>
      );
    case 'tasks':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M9 6h12M9 12h12M9 18h12" {...common} strokeWidth={2.4} />
          <Circle cx="4" cy="6" r="1.4" fill={color} />
          <Circle cx="4" cy="12" r="1.4" fill={color} />
          <Circle cx="4" cy="18" r="1.4" fill={color} />
        </Svg>
      );
    case 'schedule':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="3" y="4.5" width="18" height="16.5" rx="2.5" {...common} />
          <Line x1="8" y1="2.5" x2="8" y2="6.5" {...common} />
          <Line x1="16" y1="2.5" x2="16" y2="6.5" {...common} />
          <Line x1="3" y1="10" x2="21" y2="10" {...common} />
          <Circle cx="8" cy="14" r="1" fill={color} />
          <Circle cx="12" cy="14" r="1" fill={color} />
          <Circle cx="16" cy="14" r="1" fill={color} />
          <Circle cx="8" cy="17.5" r="1" fill={color} />
          <Circle cx="12" cy="17.5" r="1" fill={color} />
          <Circle cx="16" cy="17.5" r="1" fill={color} />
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

interface BottomTabBarProps {
  active: TabKey;
  /** Called when the already-active tab is tapped, e.g. to go back from a detail screen. */
  onActiveTabPress?: () => void;
}

/** Flat navy bottom navigation with a gold top rule, sitting above the system navigation bar. */
export const BottomTabBar: React.FC<BottomTabBarProps> = ({ active, onActiveTabPress }) => {
  const { s, fst: fs } = useDesignScale();
  const insets = useSafeAreaInsets();
  const height = useTabBarHeight();
  const { t } = useT();
  const onTabPress = useTabNavigation(active, onActiveTabPress);
  const unreadCount = useUnreadCount();

  return (
    <View
      style={[
        styles.tabBar,
        {
          height,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
          borderTopWidth: s(5),
        },
      ]}
    >
      {TAB_KEYS.map(key => {
        const isActive = active === key;
        const color = isActive ? ACTIVE_COLOR : '#FFFFFF';
        return (
          <TouchableOpacity
            key={key}
            style={[styles.tabItem, { paddingTop: s(14) }]}
            activeOpacity={0.8}
            onPress={() => onTabPress(key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <View>
              {renderTabIcon(key, isActive, color, s(38))}
              {key === 'notifications' && unreadCount > 0 && (
                <View
                  style={[
                    styles.tabBadge,
                    { width: s(14), height: s(14), borderRadius: s(7), right: s(-2), top: s(0) },
                  ]}
                />
              )}
            </View>
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              // "Assignments" is longer than the staff app's "Tasks": shrink it to fit a narrow tab
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={[
                styles.tabLabel,
                { fontSize: fs(18.5), lineHeight: fs(24), marginTop: s(2), color },
                isActive ? styles.tabLabelActive : styles.tabLabelInactive,
              ]}
            >
              {t(TAB_LABELS[key])}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: TAB_BAR_NAVY,
    borderTopColor: TAB_BAR_GOLD,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
  },
  tabBadge: {
    position: 'absolute',
    backgroundColor: '#EF4444',
  },
  tabLabel: {
    textAlign: 'center',
  },
  tabLabelActive: {
    fontFamily: typography.fonts.bold,
  },
  tabLabelInactive: {
    fontFamily: typography.fonts.medium,
  },
});
