import React, { useCallback, useMemo, useState } from 'react';
import { Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { useTabBarHeight } from '../../../components/navigation/BottomTabBar';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { GroupIcon, MessageIcon, SearchIcon } from '../../tasks/components/TaskIcons';
import { PersonIcon } from '../../profile/ProfileIcons';
import { MegaphoneIcon } from '../../profile/SettingsIcons';
import { getMyUserId } from '../../profile/staff';
import { MessageThread } from '../data';
import { toAbsoluteUrl } from '../../profile/staff';
import { TeamPerson, cdnMirror, preferMirror, readableName, switchToMirror, refreshConversations, useTeamConversations } from '../teamChat';
import { ContactPicker, ROLE_TINT } from '../components/ContactPicker';
import { formatTime } from '../../tasks/data';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';

/** Messages list, laid out like a phone's text messages app: search, one row per chat, a "New message" button. */
export const MessagesScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'Messages'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const tabBarHeight = useTabBarHeight();
  const me = getMyUserId();

  /** One row per chat with a staff member or volunteer, newest first. */
  const conversations = useTeamConversations();
  useFocusEffect(
    useCallback(() => {
      refreshConversations().catch(() => {});
    }, []),
  );
  const threads: MessageThread[] = useMemo(
    () =>
      conversations
        .filter(item => item.peer && item.lastMessage && item.lastMessageAt)
        .map(item => {
          const last = item.lastMessage!;
          const tint = ROLE_TINT[item.peer!.role];
          return {
            id: item.id,
            name: item.peer!.name,
            message:
              last.kind === 'image'
                ? 'Photo'
                : /voice-\d+s-\d+\.m4a/i.test(last.text ?? '')
                ? '🎤 Voice message'
                : readableName(last.text ?? ''),
            tag: item.peer!.role === 'volunteer' ? ('Volunteer' as const) : ('Staff' as const),
            group: 'team' as const,
            time: formatTime(item.lastMessageAt!),
            unread: item.unread,
            sent: last.senderId === me,
            avatar: 'person' as const,
            tint: tint.bg,
            tintColor: tint.color,
            photo: toAbsoluteUrl(item.peer!.avatarUrl ?? ''),
          };
        }),
    [conversations, me],
  );
  const [query, setQuery] = useState('');
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, number>>({});
  const [pickerOpen, setPickerOpen] = useState(false);

  const unreadOf = (item: MessageThread) => item.unread;

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    // One list of every chat, newest first, like WhatsApp.
    if (!needle) {
      return threads;
    }
    return threads.filter(item => [item.name, item.message, item.tag].some(text => `${text} ${t(text)}`.toLowerCase().includes(needle)));
  }, [threads, query, t]);

  const open = (item: MessageThread) => navigation.navigate('Conversation', { conversationId: item.id });

  const startChat = (person: TeamPerson) => {
    setPickerOpen(false);
    setTimeout(() => navigation.navigate('Conversation', { userId: person.id }), 150);
  };

  const renderAvatar = (item: MessageThread) => (
    <View style={[styles.avatar, { width: s(88), height: s(88), borderRadius: s(44), backgroundColor: item.tint }]}>
      {item.avatar === 'team' && <GroupIcon size={s(40)} color={item.tintColor} />}
      {item.avatar === 'announcement' && <MegaphoneIcon size={s(40)} color={item.tintColor} />}
      {item.avatar === 'person' && (item.photo && (brokenPhotos[item.photo] ?? 0) < 2 ? (
        <Image
          source={{
            uri: (brokenPhotos[item.photo] ?? 0) === 1 || preferMirror() ? cdnMirror(item.photo) : item.photo,
          }}
          style={{ width: s(88), height: s(88), borderRadius: s(44) }}
          resizeMode="cover"
          onError={() => {
            const mirrored = (brokenPhotos[item.photo!] ?? 0) === 1 || preferMirror();
            if (!mirrored && cdnMirror(item.photo!) !== item.photo) {
              switchToMirror();
            }
            // First failure: try the mirror; second: show the icon.
            setBrokenPhotos(value => ({ ...value, [item.photo!]: mirrored ? 2 : 1 }));
          }}
        />
      ) : (
        <PersonIcon size={s(48)} color={item.tintColor} />
      ))}
    </View>
  );

  return (
    <>
      <MainScreenFrame
        hideGreeting
        onBack={() => navigation.goBack()}
        title={t('Messages')}
        subtitle={t('Chat with staff and volunteers')}
        active="home"
      >
        {/* Search */}
        <View style={[styles.search, { height: s(84), borderRadius: s(42), paddingHorizontal: s(26) }]}>
          <SearchIcon size={s(36)} color={BODY} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('Search messages or name...')}
            placeholderTextColor="#7C8CA6"
            allowFontScaling={false}
            returnKeyType="search"
            style={[styles.searchInput, { fontSize: fs(26), marginLeft: s(16) }]}
          />
        </View>

        {visible.length === 0 && (
          <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(22), marginTop: s(30) }]}>
            {t('No messages found.')}
          </Text>
        )}

        {/* Chats, one row each */}
        <View style={{ marginTop: s(6) }}>
          {visible.map((item, index) => {
            const unread = unreadOf(item);
            const timeText = item.time.includes('AM') || item.time.includes('PM') ? item.time : t(item.time);
            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.7}
                onPress={() => open(item)}
                accessibilityRole="button"
                accessibilityLabel={`${t(item.name)}. ${t(item.message)}`}
                style={[
                  styles.row,
                  styles.card,
                  unread > 0 && styles.cardUnread,
                  { padding: s(18), borderRadius: s(20), marginTop: index > 0 ? s(14) : s(4) },
                ]}
              >
                {renderAvatar(item)}
                <View style={[styles.flex, { marginLeft: s(16) }]}>
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    style={[unread > 0 ? styles.nameUnread : styles.name, { fontSize: fs(30), lineHeight: fs(37) }]}
                  >
                    {t(item.name)}
                  </Text>
                  <Text
                    allowFontScaling={false}
                    numberOfLines={2}
                    style={[unread > 0 ? styles.previewUnread : styles.preview, { fontSize: fs(24), lineHeight: fs(32), marginTop: s(4) }]}
                  >
                    {item.sent ? `${t('You')}: ` : ''}
                    {t(item.message)}
                  </Text>
                </View>
                <View style={[styles.right, { marginLeft: s(10) }]}>
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    style={[unread > 0 ? styles.timeUnread : styles.time, { fontSize: fs(22) }]}
                  >
                    {timeText}
                  </Text>
                  {unread > 0 ? (
                    <View style={[styles.unread, { minWidth: s(36), height: s(36), borderRadius: s(18), marginTop: s(8) }]}>
                      <Text allowFontScaling={false} style={[styles.unreadText, { fontSize: fs(20) }]}>
                        {unread}
                      </Text>
                    </View>
                  ) : (
                    <View style={{ height: s(44) }} />
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Room so the last chat is not hidden behind the New message button */}
        <View style={{ height: s(110) }} />
      </MainScreenFrame>

      {/* New message button, like the compose button of a text messages app */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setPickerOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t('Start chat')}
        style={[styles.fab, { right: s(20), bottom: tabBarHeight + s(18), height: s(76), borderRadius: s(24), paddingHorizontal: s(26) }]}
      >
        <MessageIcon size={s(34)} color="#FFFFFF" />
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.fabText, { fontSize: fs(24), marginLeft: s(10) }]}>
          {t('Start chat')}
        </Text>
      </TouchableOpacity>

      {/* New conversation: pick a staff member or volunteer */}
      <ContactPicker visible={pickerOpen} title={t('New conversation')} onClose={() => setPickerOpen(false)} onDone={people => people[0] && startChat(people[0])} />
    </>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  caseChip: { backgroundColor: '#EAF0FB', borderWidth: 1, borderColor: '#D6E1F5' },
  caseChipText: { fontFamily: typography.fonts.semibold, color: NAVY },
  segment: { flexDirection: 'row', backgroundColor: '#EEF2F9' },
  segmentItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  segmentItemOn: { backgroundColor: BLUE },
  segmentText: { fontFamily: typography.fonts.semibold, color: NAVY },
  segmentTextOn: { color: '#FFFFFF', fontFamily: typography.fonts.bold },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EEF2F9' },
  searchInput: { flex: 1, padding: 0, fontFamily: typography.fonts.regular, color: NAVY },
  empty: { fontFamily: typography.fonts.medium, color: BODY, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE5F2',
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  cardUnread: { backgroundColor: '#EEF4FF', borderColor: '#B9CDF0' },
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { fontFamily: typography.fonts.semibold, color: NAVY },
  nameUnread: { fontFamily: typography.fonts.bold, color: NAVY },
  preview: { fontFamily: typography.fonts.regular, color: '#5B6B84' },
  previewUnread: { fontFamily: typography.fonts.semibold, color: NAVY },
  right: { alignItems: 'flex-end', minWidth: '16%' },
  time: { fontFamily: typography.fonts.regular, color: '#5B6B84' },
  timeUnread: { fontFamily: typography.fonts.bold, color: BLUE },
  unread: { alignItems: 'center', justifyContent: 'center', backgroundColor: BLUE, paddingHorizontal: 8 },
  unreadText: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  fab: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E56A0',
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 8,
  },
  fabText: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  pickerRoot: { flex: 1, backgroundColor: '#FFFFFF' },
  pickerBar: { flexDirection: 'row', alignItems: 'center' },
  pickerBack: { alignItems: 'center', justifyContent: 'center' },
  pickerTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  toBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EEF2F9', marginTop: 4 },
  toLabel: { fontFamily: typography.fonts.semibold, color: BODY },
  toInput: { flex: 1, padding: 0, fontFamily: typography.fonts.regular, color: NAVY },
  sectionLabel: { fontFamily: typography.fonts.semibold, color: BLUE },
  letter: { fontFamily: typography.fonts.bold, color: BLUE },
});
