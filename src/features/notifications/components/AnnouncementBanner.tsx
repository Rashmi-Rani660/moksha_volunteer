import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { ANNOUNCEMENT_THEME, NotificationMeta } from '../data';
import { fetchMyNotifications, subscribeUnreadCount } from '../services/notificationApiService';

/** An urgent or important announcement from the admin that has not been read yet */
interface Pending {
  id: string;
  title: string;
  priority: 'urgent' | 'important';
}

const MegaphoneIcon: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 10v4a1 1 0 0 0 1 1h3l6 4V5L7 9H4a1 1 0 0 0-1 1z" fill={color} />
    <Path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

/**
 * Home: a strip on top for urgent / important announcements not read yet, so they are not missed
 * (people do not open Notifications every day). It stays until the announcement is opened; tapping
 * it opens the announcement in full. Normal announcements only show on Notifications.
 */
export const AnnouncementBanner: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'Home'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const [pending, setPending] = useState<Pending[]>([]);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (busy.current) {
      return;
    }
    busy.current = true;
    try {
      const result = await fetchMyNotifications({ category: 'system', limit: 30 });
      const list = (result.items ?? [])
        .filter(item => item.type === 'announcement' && item.unread)
        .map(item => ({ item, priority: (item.metadata as NotificationMeta | undefined)?.priority }))
        .filter(({ priority }) => priority === 'urgent' || priority === 'important')
        // Urgent first, then the newest
        .sort((a, b) => (a.priority === b.priority ? b.item.at - a.item.at : a.priority === 'urgent' ? -1 : 1))
        .map(({ item, priority }) => ({ id: item.id, title: item.title, priority: priority as Pending['priority'] }));
      setPending(list);
    } catch {
      // Keep what is shown; the next visit tries again
    } finally {
      busy.current = false;
    }
  }, []);

  // Each time Home shows (back from reading it), and when a new notification arrives
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  useEffect(() => {
    let last = -1;
    return subscribeUnreadCount(count => {
      if (last !== -1 && count > last) {
        load();
      }
      last = count;
    });
  }, [load]);

  const first = pending[0];
  if (!first) {
    return null;
  }
  const theme = ANNOUNCEMENT_THEME[first.priority];
  const more = pending.length - 1;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => navigation.navigate('Notifications', { openId: first.id })}
      accessibilityRole="button"
      accessibilityLabel={`${t(first.priority === 'urgent' ? 'Urgent announcement' : 'Important announcement')}: ${first.title}`}
      style={[
        styles.banner,
        {
          marginBottom: s(16),
          paddingVertical: s(12),
          paddingHorizontal: s(14),
          borderRadius: s(16),
          backgroundColor: theme.background,
          borderColor: theme.border,
        },
      ]}
    >
      <View style={[styles.icon, { width: s(48), height: s(48), borderRadius: s(24), backgroundColor: theme.iconBackground }]}>
        <MegaphoneIcon size={s(26)} color={theme.color} />
      </View>
      <View style={[styles.main, { marginLeft: s(12) }]}>
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.kind, { fontSize: fs(17), color: theme.color }]}>
          {t(first.priority === 'urgent' ? 'Urgent announcement' : 'Important announcement')}
          {more > 0 ? `  ·  +${more} ${t('more')}` : ''}
        </Text>
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.title, { fontSize: fs(22), lineHeight: fs(28) }]}>
          {first.title}
        </Text>
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.hint, { fontSize: fs(16) }]}>
          {t('From Admin · Tap to read')}
        </Text>
      </View>
      <View style={[styles.readPill, { marginLeft: s(8), paddingHorizontal: s(12), height: s(34), borderRadius: s(17), backgroundColor: theme.color }]}>
        <Text allowFontScaling={false} style={[styles.readText, { fontSize: fs(16) }]}>
          {t('Read')}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5 },
  icon: { alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1 },
  kind: { fontFamily: typography.fonts.bold },
  title: { fontFamily: typography.fonts.bold, color: '#082855' },
  hint: { fontFamily: typography.fonts.regular, color: '#3C4F6B' },
  readPill: { alignItems: 'center', justifyContent: 'center' },
  readText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
});
