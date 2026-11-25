import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { useTabBarHeight } from '../../../components/navigation/BottomTabBar';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useFamilyCases } from '../../family/store';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { ChevronLeftIcon, GroupIcon, MessageIcon, SearchIcon } from '../../tasks/components/TaskIcons';
import { PersonIcon } from '../../profile/ProfileIcons';
import { MegaphoneIcon } from '../../profile/SettingsIcons';
import { MessageThread } from '../data';
import { useConversations } from '../../family/chatStore';
import { initialsOf } from '../../family/data';
import { formatTime } from '../../tasks/data';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';

/** Messages list, laid out like a phone's text messages app: search, one row per chat, a "New message" button. */
export const MessagesScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'Messages'>>();
  const { params } = useRoute<ScreenRouteProp<'Messages'>>();
  const cases = useFamilyCases();
  const familyCase = cases.find(item => item.id === params?.caseId);
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();

  /** One thread per family contact you have written to (of the chosen case, or of all your cases). */
  const chats = useConversations();
  const threads: MessageThread[] = useMemo(
    () =>
      (familyCase ? [familyCase] : cases).flatMap(item =>
        item.contacts.flatMap(contact => {
          const last = (chats[contact.id] ?? []).slice(-1)[0];
          if (!last) {
            return [];
          }
          const preview =
            last.text ?? (last.kind === 'location' ? last.location?.title : last.kind === 'image' ? 'Photo' : last.file?.name) ?? '';
          return [
            {
              id: contact.id,
              name: contact.name,
              message: preview,
              tag: 'Family' as const,
              group: 'families' as const,
              time: formatTime(last.at),
              unread: 0,
              sent: last.from === 'me',
              caseId: item.id,
              avatar: 'person' as const,
              tint: contact.tint,
              tintColor: contact.tintColor,
            },
          ];
        }),
      ),
    [cases, familyCase, chats],
  );
  const [query, setQuery] = useState('');
  const [readIds, setReadIds] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickQuery, setPickQuery] = useState('');
  const [box, setBox] = useState<'received' | 'sent'>('received');

  const unreadOf = (item: MessageThread) => (readIds.includes(item.id) ? 0 : item.unread);

  const boxCounts = useMemo(
    () => ({ received: threads.filter(item => !item.sent).length, sent: threads.filter(item => item.sent).length }),
    [threads],
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const inBox = threads.filter(item => (box === 'sent' ? item.sent : !item.sent));
    if (!needle) {
      return inBox;
    }
    return inBox.filter(item => [item.name, item.message, item.tag].some(text => `${text} ${t(text)}`.toLowerCase().includes(needle)));
  }, [threads, query, box, t]);

  const open = (item: MessageThread) => {
    setReadIds(ids => (ids.includes(item.id) ? ids : [...ids, item.id]));
    navigation.navigate('Conversation', { caseId: item.caseId, contactId: item.id });
  };

  /** Family contacts that can be messaged: the chosen case's, or everyone's when no case is chosen. */
  const recipients = useMemo(
    () =>
      (familyCase ? [familyCase] : cases).flatMap(item =>
        item.contacts.map(contact => ({ contact, caseId: item.id, caseNo: item.caseNo, family: item.family })),
      ),
    [familyCase, cases],
  );

  /** Contacts for the new conversation list: A to Z, filtered by what is typed in the "To" box. */
  const pickList = useMemo(() => {
    const needle = pickQuery.trim().toLowerCase();
    const strip = (name: string) => name.replace(/^(Mr|Mrs|Ms|Dr)\.?\s+/i, '');
    return recipients
      .filter(item => !needle || `${item.contact.name} ${item.caseNo} ${item.family} ${item.contact.relationship}`.toLowerCase().includes(needle))
      .sort((a, b) => strip(a.contact.name).localeCompare(strip(b.contact.name)));
  }, [recipients, pickQuery]);

  const closePicker = () => {
    setPickerOpen(false);
    setPickQuery('');
  };

  const startChat = (caseId: string, contactId: string) => {
    closePicker();
    setTimeout(() => navigation.navigate('Conversation', { caseId, contactId }), 150);
  };

  const renderAvatar = (item: MessageThread) => (
    <View style={[styles.avatar, { width: s(88), height: s(88), borderRadius: s(44), backgroundColor: item.tint }]}>
      {item.avatar === 'team' && <GroupIcon size={s(40)} color={item.tintColor} />}
      {item.avatar === 'announcement' && <MegaphoneIcon size={s(40)} color={item.tintColor} />}
      {item.avatar === 'person' && <PersonIcon size={s(48)} color={item.tintColor} />}
    </View>
  );

  return (
    <>
      <MainScreenFrame
        hideGreeting
        onBack={() => navigation.goBack()}
        title={t('Messages')}
        subtitle={t('Communicate with your team, families and coordinators')}
        active="home"
      >
        {familyCase && (
          <View style={[styles.caseChip, { borderRadius: s(14), paddingVertical: s(8), paddingHorizontal: s(14), marginBottom: s(10) }]}>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.caseChipText, { fontSize: fs(21) }]}>
              {familyCase.caseNo}  •  {t(familyCase.family)}
            </Text>
          </View>
        )}

        {/* Received and Sent */}
        <View style={[styles.segment, { borderRadius: s(18), padding: s(5), marginBottom: s(12) }]}>
          {(['received', 'sent'] as const).map(key => {
            const selected = box === key;
            return (
              <TouchableOpacity
                key={key}
                activeOpacity={0.85}
                onPress={() => setBox(key)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.segmentItem, { height: s(60), borderRadius: s(14) }, selected && styles.segmentItemOn]}
              >
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.segmentText, { fontSize: fs(24) }, selected && styles.segmentTextOn]}>
                  {t(key === 'received' ? 'Received' : 'Sent')} ({boxCounts[key]})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Search */}
        <View style={[styles.search, { height: s(66), borderRadius: s(33), paddingHorizontal: s(20) }]}>
          <SearchIcon size={s(30)} color={BODY} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('Search messages, name or case ID...')}
            placeholderTextColor="#7C8CA6"
            allowFontScaling={false}
            returnKeyType="search"
            style={[styles.searchInput, { fontSize: fs(22), marginLeft: s(12) }]}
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
                style={[styles.row, index > 0 && styles.rowDivider, { paddingVertical: s(14) }]}
              >
                {renderAvatar(item)}
                <View style={[styles.flex, { marginLeft: s(16) }]}>
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    style={[unread > 0 ? styles.nameUnread : styles.name, { fontSize: fs(26), lineHeight: fs(32) }]}
                  >
                    {t(item.name)}
                  </Text>
                  <Text
                    allowFontScaling={false}
                    numberOfLines={2}
                    style={[unread > 0 ? styles.previewUnread : styles.preview, { fontSize: fs(21), lineHeight: fs(28), marginTop: s(2) }]}
                  >
                    {item.sent ? `${t('You')}: ` : ''}
                    {t(item.message)}
                  </Text>
                </View>
                <View style={[styles.right, { marginLeft: s(10) }]}>
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    style={[unread > 0 ? styles.timeUnread : styles.time, { fontSize: fs(20) }]}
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

      {/* New conversation: a "To" search box and all contacts, like a text messages app */}
      <Modal visible={pickerOpen} animationType="slide" onRequestClose={closePicker}>
        <View style={[styles.pickerRoot, { paddingTop: insets.top }]}>
          <View style={[styles.pickerBar, { height: s(88), paddingHorizontal: s(10) }]}>
            <TouchableOpacity
              onPress={closePicker}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel={t('Back')}
              style={[styles.pickerBack, { width: s(64), height: s(64) }]}
            >
              <ChevronLeftIcon size={s(40)} color={NAVY} />
            </TouchableOpacity>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.pickerTitle, { fontSize: fs(32), marginLeft: s(6) }]}>
              {t('New conversation')}
            </Text>
          </View>

          <View style={[styles.toBox, { height: s(72), borderRadius: s(36), marginHorizontal: s(16), paddingHorizontal: s(22) }]}>
            <Text allowFontScaling={false} style={[styles.toLabel, { fontSize: fs(24), marginRight: s(14) }]}>
              {t('To')}
            </Text>
            <TextInput
              value={pickQuery}
              onChangeText={setPickQuery}
              placeholder={t('Type a name or case ID')}
              placeholderTextColor="#7C8CA6"
              allowFontScaling={false}
              autoFocus
              returnKeyType="search"
              style={[styles.toInput, { fontSize: fs(23) }]}
            />
            <SearchIcon size={s(30)} color={BODY} />
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, s(20)) + s(20) }}>
            <Text allowFontScaling={false} style={[styles.sectionLabel, { fontSize: fs(21), marginTop: s(18), marginLeft: s(24), marginBottom: s(6) }]}>
              {t('All contacts')}
            </Text>
            {pickList.length === 0 && (
              <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(22), marginTop: s(30) }]}>
                {t('No contacts found.')}
              </Text>
            )}
            {pickList.map(({ contact, caseId, caseNo, family }, index) => {
              const letter = contact.name.replace(/^(Mr|Mrs|Ms|Dr)\.?\s+/i, '').charAt(0).toUpperCase();
              const prevLetter = index > 0 ? pickList[index - 1].contact.name.replace(/^(Mr|Mrs|Ms|Dr)\.?\s+/i, '').charAt(0).toUpperCase() : '';
              return (
                <TouchableOpacity
                  key={contact.id}
                  activeOpacity={0.7}
                  onPress={() => startChat(caseId, contact.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('New conversation')} ${contact.name}`}
                  style={[styles.row, { paddingVertical: s(12), paddingHorizontal: s(20) }]}
                >
                  <Text allowFontScaling={false} style={[styles.letter, { width: s(36), fontSize: fs(26) }]}>
                    {letter !== prevLetter ? letter : ''}
                  </Text>
                  <View style={[styles.avatar, { width: s(76), height: s(76), borderRadius: s(38), backgroundColor: contact.tint }]}>
                    <PersonIcon size={s(42)} color={contact.tintColor} />
                  </View>
                  <View style={[styles.flex, { marginLeft: s(16) }]}>
                    <Text allowFontScaling={false} numberOfLines={1} style={[styles.name, { fontSize: fs(26) }]}>
                      {contact.name}
                    </Text>
                    <Text allowFontScaling={false} numberOfLines={1} style={[styles.preview, { fontSize: fs(20), marginTop: s(2) }]}>
                      {t(contact.relationship)}  •  {caseNo} {t(family)}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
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
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#D6DEEC' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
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
