import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import {
  CameraIcon,
  ChevronLeftIcon,
  FileTextIcon,
  GroupIcon,
  ImageIcon,
  MessageIcon,
  PinIcon,
} from '../../tasks/components/TaskIcons';
import { PhoneIcon } from '../../profile/ProfileIcons';
import { MegaphoneIcon } from '../../profile/SettingsIcons';
import { pickEvidence } from '../../tasks/uploads';
import { initialsOf } from '../data';
import { useFamilyCases } from '../store';
import { ChatMessage, clearChat, sendMessage, useChat } from '../chatStore';
import { logOutgoingCall } from '../calls';
import { DotsIcon } from '../FamilyIcons';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';
const CHAT_BG = '#EAF0F8';
const MINE = '#D6E6FB';

/** Chat column and bottom sheets stay this wide (dp) on tablets and are centred. */
const MAX_COLUMN_WIDTH = 820;
const MAX_SHEET_WIDTH = 560;

const QUICK_REPLIES = [
  'Namaste, our team is on the way.',
  'Ambulance will reach you shortly.',
  'Please share your location.',
  'Documents received. Thank you.',
  'अंतिम संस्कार की व्यवस्था के लिए हम आपसे पुनः संपर्क करेंगे।',
];

const EMOJIS = ['🙏', '😊', '👍', '❤️', '😢', '🕊️', '🪔', '✅', '📍', '📞', '🚑', '⏰'];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const timeOf = (at: number) => {
  const date = new Date(at);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${minutes < 10 ? '0' : ''}${minutes} ${hours >= 12 ? 'PM' : 'AM'}`;
};

const dayKey = (at: number) => {
  const date = new Date(at);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
};

const dayLabel = (at: number, todayText: string, yesterdayText: string) => {
  const date = new Date(at);
  const text = `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  if (dayKey(at) === dayKey(Date.now())) {
    return `${todayText}, ${text}`;
  }
  if (dayKey(at) === dayKey(Date.now() - 24 * 60 * 60 * 1000)) {
    return `${yesterdayText}, ${text}`;
  }
  return text;
};

const sizeOf = (bytes?: number) => {
  if (!bytes) {
    return '';
  }
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

const DoubleTick: React.FC<{ size: number }> = ({ size }) => (
  <Svg width={size * 1.4} height={size} viewBox="0 0 28 20" fill="none">
    <Path d="M2 11l5 5L17 4" stroke={BLUE} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M11 14l2.5 2.5L25 4" stroke={BLUE} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/** Flat map thumbnail with a red pin, so no map SDK is needed. */
const MapThumb: React.FC<{ width: number; height: number }> = ({ width, height }) => (
  <Svg width={width} height={height} viewBox="0 0 120 100">
    <Defs>
      <LinearGradient id="map" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor="#E8EDF3" />
        <Stop offset="1" stopColor="#D3DCE6" />
      </LinearGradient>
    </Defs>
    <Rect width="120" height="100" fill="url(#map)" />
    <Path d="M-5 70L125 40M20 -5L45 105M80 -5L100 105M-5 20L125 8" stroke="#FFFFFF" strokeWidth={5} />
    <Path d="M60 22a14 14 0 0 0-14 14c0 10 14 28 14 28s14-18 14-28A14 14 0 0 0 60 22z" fill="#E53935" />
    <Circle cx="60" cy="36" r="5.5" fill="#FFFFFF" />
  </Svg>
);

/** Who the chat is with: a family contact (from Family screens) or a thread from the Messages list. */
interface Peer {
  key: string;
  name: string;
  subtitle: string;
  phone?: string;
  avatar: 'person' | 'team' | 'announcement';
  tint: string;
  tintColor: string;
  initials: string;
  /** Announcements are broadcast only. */
  readOnly?: boolean;
  caseId?: string;
}

export const ConversationScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'Conversation'>>();
  const { params } = useRoute<ScreenRouteProp<'Conversation'>>();
  const { s, fst: fs, width: screenWidth } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const cases = useFamilyCases();

  const peer: Peer = useMemo(() => {
    const familyCase = cases.find(item => item.id === params?.caseId) ?? cases[0];
    const contact = familyCase.contacts.find(item => item.id === params?.contactId) ?? familyCase.contacts[0];
    return {
      key: contact.id,
      name: contact.name,
      subtitle: `${t(contact.relationship)}  •  ${t('Case ID')}: ${familyCase.caseNo}`,
      phone: contact.phone,
      avatar: 'person',
      tint: contact.tint,
      tintColor: contact.tintColor,
      initials: initialsOf(contact.name),
      caseId: familyCase.id,
    };
  }, [params, cases, t]);

  const messages = useChat(peer.key);
  const [text, setText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [repliesOpen, setRepliesOpen] = useState(false);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardOpen(true);
      setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 50);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const columnWidth = Math.min(screenWidth, MAX_COLUMN_WIDTH);
  const bubbleMax = Math.min(columnWidth * 0.8, 520);
  // Media inside a bubble never exceeds the bubble's inner width.
  const mediaWidth = Math.min(s(420), bubbleMax - s(28));
  const sheetWidth = Math.min(screenWidth, MAX_SHEET_WIDTH);
  // 5 across on wide sheets, 3 across (two rows) on narrow phones.
  const attachCols = sheetWidth >= 440 ? 5 : 3;
  const attachIcon = Math.min(Math.max(s(96), 54), 78);

  const rows = useMemo(() => {
    const result: Array<{ type: 'day'; key: string; at: number } | { type: 'msg'; key: string; msg: ChatMessage }> = [];
    let lastDay = '';
    messages.forEach(msg => {
      const day = dayKey(msg.at);
      if (day !== lastDay) {
        result.push({ type: 'day', key: `d-${day}`, at: msg.at });
        lastDay = day;
      }
      result.push({ type: 'msg', key: msg.id, msg });
    });
    return result;
  }, [messages]);

  const open = (url: string) => Linking.openURL(url).catch(() => Alert.alert(t('Unable to open this file.')));

  const send = () => {
    const value = text.trim();
    if (!value) {
      return;
    }
    sendMessage(peer.key, { kind: 'text', text: value });
    setText('');
    setEmojiOpen(false);
  };

  const failed = (error: unknown) =>
    Alert.alert(t('Upload failed'), error instanceof Error ? error.message : t('Please try again.'));

  const addPhoto = (source: 'camera-system' | 'gallery') =>
    pickEvidence('photo', source)
      .then(files => files.forEach(file => sendMessage(peer.key, { kind: 'image', image: file.uri })))
      .catch(failed);

  const addDocument = () =>
    pickEvidence('document', 'files')
      .then(files =>
        files.forEach(file => sendMessage(peer.key, { kind: 'file', file: { name: file.name, size: file.size, uri: file.uri } })),
      )
      .catch(failed);

  const addLocation = () =>
    pickEvidence('location', 'location')
      .then(files =>
        files.forEach(file => {
          const [lat, lng] = file.uri.replace('geo:', '').split(',');
          sendMessage(peer.key, {
            kind: 'location',
            location: { title: t('My Location'), subtitle: file.name, url: `https://www.google.com/maps?q=${lat},${lng}` },
          });
        }),
      )
      .catch(failed);

  /** Closes the sheet first so the system picker is not covered by the modal. */
  const afterClose = (action: () => void) => () => {
    setAttachOpen(false);
    setTimeout(action, 250);
  };

  const attachments = [
    { key: 'camera', label: 'Camera', bg: '#E5E0FA', color: '#5B3FC0', icon: CameraIcon, onPress: afterClose(() => addPhoto('camera-system')) },
    { key: 'gallery', label: 'Gallery', bg: '#FBE3EC', color: '#B83A66', icon: ImageIcon, onPress: afterClose(() => addPhoto('gallery')) },
    { key: 'doc', label: 'Document', bg: '#DDE8FA', color: BLUE, icon: FileTextIcon, onPress: afterClose(addDocument) },
    { key: 'loc', label: 'Location', bg: '#DFF3E6', color: '#1B7F3B', icon: PinIcon, onPress: afterClose(addLocation) },
    { key: 'reply', label: 'Quick Reply', bg: '#FFF1D6', color: '#B26A00', icon: MessageIcon, onPress: afterClose(() => setRepliesOpen(true)) },
  ];

  const openMenu = () =>
    Alert.alert(peer.name, undefined, [
      ...(peer.caseId
        ? [{ text: t('View Details'), onPress: () => navigation.navigate('FamilyContacts', { caseId: peer.caseId }) }]
        : []),
      {
        text: t('Clear Chat'),
        style: 'destructive' as const,
        onPress: () =>
          Alert.alert(t('Clear Chat'), t('Delete all messages in this conversation?'), [
            { text: t('Cancel'), style: 'cancel' },
            { text: t('Clear Chat'), style: 'destructive', onPress: () => clearChat(peer.key) },
          ]),
      },
      { text: t('Cancel'), style: 'cancel' },
    ]);

  const renderAvatar = (size: number, fontSize: number) => (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: peer.tint }]}>
      {peer.avatar === 'team' ? (
        <GroupIcon size={size * 0.52} color={peer.tintColor} />
      ) : peer.avatar === 'announcement' ? (
        <MegaphoneIcon size={size * 0.52} color={peer.tintColor} />
      ) : (
        <Text allowFontScaling={false} style={[styles.initials, { fontSize, color: peer.tintColor }]}>
          {peer.initials}
        </Text>
      )}
    </View>
  );

  const renderBubble = (msg: ChatMessage) => {
    const mine = msg.from === 'me';
    const time = (
      <View style={styles.meta}>
        <Text allowFontScaling={false} style={[styles.time, { fontSize: fs(17) }]}>
          {timeOf(msg.at)}
        </Text>
        {mine ? (
          <View style={{ marginLeft: s(6) }}>
            <DoubleTick size={s(18)} />
          </View>
        ) : null}
      </View>
    );

    let content: React.ReactNode;
    if (msg.kind === 'location' && msg.location) {
      const { title, subtitle, url } = msg.location;
      content = (
        <View>
          <View style={[styles.mapBox, { width: mediaWidth, height: mediaWidth * 0.48, borderRadius: s(12) }]}>
            <MapThumb width={mediaWidth} height={mediaWidth * 0.48} />
          </View>
          <View style={[styles.locationTitleRow, { marginTop: s(8) }]}>
            <PinIcon size={s(26)} color={NAVY} />
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.locationTitle, { fontSize: fs(24), marginLeft: s(6) }]}>
              {title}
            </Text>
          </View>
          <Text allowFontScaling={false} numberOfLines={2} style={[styles.bubbleText, { fontSize: fs(21), marginTop: s(2) }]}>
            {subtitle}
          </Text>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => open(url)}
            accessibilityRole="button"
            style={[styles.mapButton, { borderRadius: s(12), paddingHorizontal: s(14), paddingVertical: s(6), marginTop: s(8) }]}
          >
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.mapButtonText, { fontSize: fs(20) }]}>
              {t('View on Map')}
            </Text>
          </TouchableOpacity>
        </View>
      );
    } else if (msg.kind === 'file' && msg.file) {
      const { name, size, uri } = msg.file;
      const ext = (name.split('.').pop() ?? 'FILE').slice(0, 4).toUpperCase();
      content = (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => (uri ? open(uri) : Alert.alert(name, t('This file is not available offline.')))}
          accessibilityRole="button"
          style={[styles.fileCard, { borderRadius: s(12), padding: s(10) }]}
        >
          <View style={[styles.fileIcon, { width: s(54), height: s(60), borderRadius: s(8) }]}>
            <Text allowFontScaling={false} style={[styles.fileIconText, { fontSize: fs(16) }]}>
              {ext}
            </Text>
          </View>
          <View style={[styles.flex, { marginLeft: s(12) }]}>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.fileName, { fontSize: fs(22) }]}>
              {name}
            </Text>
            {size ? (
              <Text allowFontScaling={false} style={[styles.bubbleText, { fontSize: fs(19) }]}>
                {sizeOf(size)}
              </Text>
            ) : null}
          </View>
          <Svg width={s(30)} height={s(30)} viewBox="0 0 24 24" fill="none">
            <Path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" stroke={NAVY} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </TouchableOpacity>
      );
    } else if (msg.kind === 'image' && msg.image) {
      content = <Image source={{ uri: msg.image }} style={{ width: mediaWidth, height: mediaWidth, borderRadius: s(12) }} resizeMode="cover" />;
    } else {
      content = (
        <Text allowFontScaling={false} style={[styles.bubbleText, { fontSize: fs(24), lineHeight: fs(32) }]}>
          {msg.text}
        </Text>
      );
    }

    return (
      <View style={[styles.line, mine ? styles.lineMine : styles.lineTheirs, { marginTop: s(8) }]}>
        <View
          style={[
            styles.bubble,
            mine ? styles.bubbleMine : styles.bubbleTheirs,
            { maxWidth: bubbleMax, borderRadius: s(14), paddingHorizontal: s(14), paddingTop: s(10), paddingBottom: s(6) },
            mine ? { borderTopRightRadius: s(4) } : { borderTopLeftRadius: s(4) },
          ]}
        >
          {content}
          {time}
        </View>
      </View>
    );
  };

  const hasText = text.trim().length > 0;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      {/* Header: back, avatar, name and details, call, menu */}
      <View style={[styles.header, { paddingTop: insets.top + s(8), paddingBottom: s(10) }]}>
        <View style={[styles.headerInner, { paddingHorizontal: s(8) }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel={t('Back')}
          style={{ width: s(50), height: s(56), alignItems: 'center', justifyContent: 'center' }}
        >
          <ChevronLeftIcon size={s(38)} />
        </TouchableOpacity>
        {renderAvatar(s(70), fs(26))}
        <View style={[styles.flex, { marginLeft: s(12) }]}>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.title, { fontSize: fs(27) }]}>
            {peer.name}
          </Text>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.subtitle, { fontSize: fs(19) }]}>
            {peer.subtitle}
          </Text>
        </View>
        {peer.phone ? (
          <TouchableOpacity
            onPress={() => {
              if (peer.caseId) {
                logOutgoingCall(peer.caseId, peer.key, peer.name);
              }
              open(`tel:+91${peer.phone}`);
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={t('Call')}
            style={{ width: s(54), height: s(56), alignItems: 'center', justifyContent: 'center' }}
          >
            <PhoneIcon size={s(32)} color={NAVY} />
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          onPress={openMenu}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel={t('More options')}
          style={{ width: s(46), height: s(56), alignItems: 'center', justifyContent: 'center' }}
        >
          <DotsIcon size={s(32)} color={NAVY} />
        </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView style={[styles.flex, styles.column]} behavior="padding">
        {/* Messages */}
        <ScrollView
          ref={scroller}
          style={styles.flex}
          contentContainerStyle={{ paddingHorizontal: s(14), paddingBottom: s(12) }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: true })}
        >
          {rows.length === 0 ? (
            <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(23), marginTop: s(60) }]}>
              {t('No messages yet. Say hello!')}
            </Text>
          ) : null}
          {rows.map(row =>
            row.type === 'day' ? (
              <View key={row.key} style={[styles.dayWrap, { marginTop: s(14) }]}>
                <View style={[styles.dayChip, { borderRadius: s(14), paddingHorizontal: s(16), paddingVertical: s(6) }]}>
                  <Text allowFontScaling={false} style={[styles.dayText, { fontSize: fs(19) }]}>
                    {dayLabel(row.at, t('Today'), t('Yesterday'))}
                  </Text>
                </View>
              </View>
            ) : (
              <View key={row.key}>{renderBubble(row.msg)}</View>
            ),
          )}
        </ScrollView>

        {emojiOpen && !peer.readOnly ? (
          <View style={[styles.emojiTray, { paddingHorizontal: s(10), paddingVertical: s(8) }]}>
            {EMOJIS.map(emoji => (
              <TouchableOpacity key={emoji} onPress={() => setText(value => value + emoji)} style={styles.emojiButton} accessibilityRole="button">
                <Text allowFontScaling={false} style={{ fontSize: fs(30) }}>
                  {emoji}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        {/* Input bar */}
        {peer.readOnly ? (
          <View style={[styles.readOnly, { paddingVertical: s(18), paddingBottom: Math.max(insets.bottom, s(18)) }]}>
            <Text allowFontScaling={false} style={[styles.readOnlyText, { fontSize: fs(21) }]}>
              {t('Only admins can send messages.')}
            </Text>
          </View>
        ) : (
          <View style={[styles.inputBar, { paddingHorizontal: s(10), paddingTop: s(8), paddingBottom: keyboardOpen ? s(10) : Math.max(insets.bottom, s(10)), columnGap: s(8) }]}>
            <View style={[styles.inputBox, { minHeight: s(84), borderRadius: s(42), paddingHorizontal: s(16) }]}>
              <TouchableOpacity onPress={() => setEmojiOpen(value => !value)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityRole="button" accessibilityLabel="Emoji">
                <Text allowFontScaling={false} style={{ fontSize: fs(36) }}>
                  {emojiOpen ? '⌨️' : '😊'}
                </Text>
              </TouchableOpacity>
              <TextInput
                allowFontScaling={false}
                value={text}
                onChangeText={setText}
                placeholder={t('Type a message...')}
                placeholderTextColor="#8A97AD"
                multiline
                style={[styles.input, { fontSize: fs(26), marginHorizontal: s(12), maxHeight: s(170), paddingVertical: s(8) }]}
              />
              <TouchableOpacity onPress={() => setAttachOpen(true)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityRole="button" accessibilityLabel={t('Attach')}>
                <Svg width={s(38)} height={s(38)} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M21 11l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8L13.2 3.2a3.7 3.7 0 0 1 5.2 5.2L9.8 17a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9"
                    stroke={BODY}
                    strokeWidth={1.9}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </TouchableOpacity>
              {!hasText ? (
                <TouchableOpacity
                  onPress={() => addPhoto('camera-system')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel={t('Camera')}
                  style={{ marginLeft: s(12) }}
                >
                  <CameraIcon size={s(38)} color={BODY} />
                </TouchableOpacity>
              ) : null}
            </View>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={send}
              disabled={!hasText}
              accessibilityRole="button"
              accessibilityState={{ disabled: !hasText }}
              accessibilityLabel={t('Send')}
              style={[styles.sendButton, { width: s(84), height: s(84), borderRadius: s(42), opacity: hasText ? 1 : 0.45 }]}
            >
              <Svg width={s(38)} height={s(38)} viewBox="0 0 24 24" fill="none">
                <Path d="M3 11.5L21 3l-8.5 18-2.2-7.3z" stroke="#FFFFFF" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>

      {/* Attachment sheet */}
      <Modal visible={attachOpen} transparent animationType="slide" onRequestClose={() => setAttachOpen(false)}>
        <View style={styles.modalRoot}>
          <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setAttachOpen(false)} />
          <View style={[styles.sheet, { maxHeight: '80%', borderTopLeftRadius: s(24), borderTopRightRadius: s(24) }]}>
            <View style={[styles.grabber, { marginTop: s(10) }]} />
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: s(16), paddingBottom: Math.max(insets.bottom, s(20)) }}
            >
              <View style={[styles.attachGrid, { rowGap: s(18) }]}>
                {attachments.map(item => {
                  const Icon = item.icon;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      activeOpacity={0.85}
                      onPress={item.onPress}
                      accessibilityRole="button"
                      accessibilityLabel={t(item.label)}
                      style={[styles.attachItem, { width: `${100 / attachCols}%` }]}
                    >
                      <View style={[styles.attachIcon, { width: attachIcon, height: attachIcon, borderRadius: attachIcon / 2, backgroundColor: item.bg }]}>
                        <Icon size={attachIcon * 0.46} color={item.color} />
                      </View>
                      <Text
                        allowFontScaling={false}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.75}
                        style={[styles.attachLabel, { fontSize: fs(20), marginTop: s(8), paddingHorizontal: 2 }]}
                      >
                        {t(item.label)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Quick replies */}
      <Modal visible={repliesOpen} transparent animationType="slide" onRequestClose={() => setRepliesOpen(false)}>
        <View style={styles.modalRoot}>
          <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setRepliesOpen(false)} />
          <View style={[styles.sheet, { maxHeight: '75%', borderTopLeftRadius: s(24), borderTopRightRadius: s(24) }]}>
            <View style={[styles.grabber, { marginTop: s(10) }]} />
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: s(18), paddingBottom: Math.max(insets.bottom, s(18)) }}
            >
              <Text allowFontScaling={false} style={[styles.sheetTitle, { fontSize: fs(29) }]}>
                {t('Quick Reply')}
              </Text>
              {QUICK_REPLIES.map((reply, index) => (
                <TouchableOpacity
                  key={reply}
                  activeOpacity={0.85}
                  onPress={() => {
                    sendMessage(peer.key, { kind: 'text', text: reply });
                    setRepliesOpen(false);
                  }}
                  accessibilityRole="button"
                  style={[index > 0 && styles.replyDivider, { paddingVertical: s(14) }]}
                >
                  <Text allowFontScaling={false} style={[styles.replyText, { fontSize: fs(23) }]}>
                    {reply}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  column: { width: '100%', maxWidth: MAX_COLUMN_WIDTH, alignSelf: 'center' },
  root: { flex: 1, backgroundColor: CHAT_BG },
  header: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E1E8F4',
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  headerInner: { width: '100%', maxWidth: MAX_COLUMN_WIDTH, alignSelf: 'center', flexDirection: 'row', alignItems: 'center' },
  title: { fontFamily: typography.fonts.bold, color: NAVY },
  subtitle: { fontFamily: typography.fonts.regular, color: BODY, marginTop: 1 },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: typography.fonts.bold },
  empty: { fontFamily: typography.fonts.medium, color: BODY, textAlign: 'center' },
  dayWrap: { alignItems: 'center' },
  dayChip: { backgroundColor: '#D9E3F2' },
  dayText: { fontFamily: typography.fonts.medium, color: NAVY },
  line: { flexDirection: 'row' },
  lineMine: { justifyContent: 'flex-end' },
  lineTheirs: { justifyContent: 'flex-start' },
  bubble: {
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.05,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  bubbleMine: { backgroundColor: MINE },
  bubbleTheirs: { backgroundColor: '#FFFFFF' },
  bubbleText: { fontFamily: typography.fonts.regular, color: NAVY },
  meta: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: 2 },
  time: { fontFamily: typography.fonts.regular, color: BODY },
  mapBox: { overflow: 'hidden' },
  locationTitleRow: { flexDirection: 'row', alignItems: 'center' },
  locationTitle: { fontFamily: typography.fonts.bold, color: NAVY, flexShrink: 1 },
  mapButton: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C5D9F3' },
  mapButtonText: { fontFamily: typography.fonts.medium, color: BLUE },
  fileCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F6FC', borderWidth: 1, borderColor: '#E1E8F4' },
  fileIcon: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#E53935' },
  fileIconText: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  fileName: { fontFamily: typography.fonts.semibold, color: NAVY },
  emojiTray: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E1E8F4' },
  emojiButton: { padding: 8 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', backgroundColor: CHAT_BG },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D6E1F5',
  },
  input: { flex: 1, padding: 0, fontFamily: typography.fonts.regular, color: NAVY },
  sendButton: { alignItems: 'center', justifyContent: 'center', backgroundColor: NAVY },
  readOnly: { alignItems: 'center', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E1E8F4' },
  readOnlyText: { fontFamily: typography.fonts.medium, color: BODY },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(8,40,85,0.45)' },
  sheet: { width: '100%', maxWidth: MAX_SHEET_WIDTH, alignSelf: 'center', backgroundColor: '#FFFFFF' },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#D6E1F5' },
  sheetTitle: { fontFamily: typography.fonts.bold, color: NAVY, marginBottom: 6 },
  attachGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  attachItem: { alignItems: 'center' },
  attachIcon: { alignItems: 'center', justifyContent: 'center' },
  attachLabel: { fontFamily: typography.fonts.medium, color: NAVY },
  replyDivider: { borderTopWidth: 1, borderTopColor: '#E8EEF8' },
  replyText: { fontFamily: typography.fonts.regular, color: NAVY },
});
