import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
  useWindowDimensions,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import Video from 'react-native-video';
import {
  CameraIcon,
  ChevronLeftIcon,
  ClockIcon,
  VideoIcon,
  FileTextIcon,
  GroupIcon,
  ImageIcon,
  MessageIcon,
  PinIcon,
} from '../../tasks/components/TaskIcons';
import { MegaphoneIcon } from '../../profile/SettingsIcons';
import { getMyUserId } from '../../profile/staff';
import { pickEvidence } from '../../tasks/uploads';
import { initialsOf } from '../data';
import {
  TeamMessage,
  loadMessages,
  markRead,
  openConversationWith,
  refreshContacts,
  refreshConversations,
  sendFile,
  sendLocation,
  sendText,
  sendTyping,
  usePeerTyping,
  useTeamContacts,
  useTeamConversations,
  usePresence,
  useTeamMessages,
  watchPresence,
  readableName,
  cdnMirror,
  localCopyOf,
  preferMirror,
  switchToMirror,
} from '../../messages/teamChat';
import { ROLE_TINT } from '../../messages/components/ContactPicker';
import { PdfPage, openFileInApp, openFileWith, renderPdfPages } from '../../../services/fileOpener';
import {
  askMicPermission,
  cancelRecording,
  clock,
  isVoiceFile,
  recordingLevel,
  startRecording,
  stopRecording,
  voiceSeconds,
  voiceSupported,
} from '../../../services/voiceRecorder';
import { toAbsoluteUrl } from '../../profile/staff';
import { UserPhoto } from '../../profile/UserPhoto';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const META = '#5E6E86';
const BLUE = '#1E56A0';
const CHAT_BG = '#EAF0F8';
const MINE = '#D6E6FB';
const THEIRS = '#FFFFFF';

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

const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  mp4: 'video/mp4',
  webm: 'video/webm',
};

/** The file's real type (pickers sometimes give none or "octet-stream"); PDFs always end in .pdf. */
const normaliseFile = (rawName: string, mimeType: string | undefined, fallback: string) => {
  const name = readableName(rawName);
  const ext = (name.split('.').length > 1 ? name.split('.').pop() ?? '' : '').toLowerCase();
  const type = mimeType && mimeType !== 'application/octet-stream' ? mimeType : MIME_BY_EXT[ext] ?? fallback;
  const fixedName = type === 'application/pdf' && ext !== 'pdf' ? `${name}.pdf` : name;
  return { name: fixedName, type };
};

const isVideoFile = (file?: { url: string; mimeType?: string }) =>
  !!file && ((file.mimeType ?? '').startsWith('video/') || file.url.includes('/video/upload/'));

/** Cloudinary makes a still from a video when the link ends in .jpg. */
const videoPoster = (url: string) =>
  url.startsWith('http') && url.includes('/video/upload/') ? url.replace(/\.[a-z0-9]+$/i, '.jpg') : undefined;

/** An image or video that switches to Cloudinary's second address when the first will not load. */
const firstUri = (url: string) => localCopyOf(url) ?? (preferMirror() ? cdnMirror(url) : url);

const useMirrorUri = (url: string) => {
  const [uri, setUri] = useState(() => firstUri(url));
  useEffect(() => setUri(firstUri(url)), [url]);
  const onError = () => {
    if (uri === url) {
      switchToMirror();
    }
    setUri(cdnMirror(url));
  };
  return { uri, onError };
};

const ChatImage = ({ url, onError: onFail, ...props }: { url: string } & Omit<React.ComponentProps<typeof Image>, 'source'>) => {
  const { uri, onError } = useMirrorUri(url);
  return (
    <Image
      {...props}
      source={{ uri }}
      onError={event => {
        if (uri === url && cdnMirror(url) !== url) {
          onError();
        } else {
          onFail?.(event);
        }
      }}
    />
  );
};

const ChatVideo = ({ url, ...props }: { url: string } & Omit<React.ComponentProps<typeof Video>, 'source'>) => {
  const { uri, onError } = useMirrorUri(url);
  return <Video {...props} source={{ uri }} onError={onError} />;
};

/** A voice message, like WhatsApp: play / pause, a progress line and the time. */
const VoiceBubble = ({
  url,
  name,
  pending,
  mine,
  width,
  s,
  fs,
}: {
  url: string;
  name: string;
  pending?: boolean;
  mine: boolean;
  width: number;
  s: (n: number) => number;
  fs: (n: number) => number;
}) => {
  const { uri, onError } = useMirrorUri(url);
  const player = useRef<React.ComponentRef<typeof Video>>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(voiceSeconds(name));
  const [loading, setLoading] = useState(false);
  const progress = duration > 0 ? Math.min(1, position / duration) : 0;
  const accent = mine ? '#1E56A0' : '#1B7F3B';

  return (
    <View style={[styles.voiceRow, { width, paddingVertical: s(6), paddingHorizontal: s(4) }]}>
      <TouchableOpacity
        onPress={() => {
          if (!playing) {
            setLoading(position === 0);
          }
          setPlaying(value => !value);
        }}
        disabled={pending}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Pause' : 'Play'}
        style={[styles.voicePlay, { width: s(70), height: s(70), borderRadius: s(35), backgroundColor: accent }]}
      >
        {pending || (playing && loading) ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : playing ? (
          <Svg width={s(34)} height={s(34)} viewBox="0 0 24 24">
            <Path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="#FFFFFF" />
          </Svg>
        ) : (
          <Svg width={s(34)} height={s(34)} viewBox="0 0 24 24">
            <Path d="M8 5.5v13l11-6.5z" fill="#FFFFFF" />
          </Svg>
        )}
      </TouchableOpacity>
      <View style={[styles.flex, { marginLeft: s(14) }]}>
        <View style={[styles.voiceTrack, { height: s(6), borderRadius: s(3) }]}>
          <View style={[styles.voiceFill, { width: `${progress * 100}%`, borderRadius: s(3), backgroundColor: accent }]} />
          <View
            style={[
              styles.voiceKnob,
              { left: `${progress * 100}%`, width: s(20), height: s(20), borderRadius: s(10), marginLeft: -s(10), top: -s(7), backgroundColor: accent },
            ]}
          />
        </View>
        <View style={[styles.voiceMeta, { marginTop: s(10) }]}>
          <MicGlyph size={s(26)} color={accent} />
          <Text allowFontScaling={false} style={[styles.voiceTime, { fontSize: fs(21), marginLeft: s(6) }]}>
            {clock(playing || position > 0 ? position : duration)}
          </Text>
        </View>
      </View>
      {!pending ? (
        <Video
          ref={player}
          source={{ uri }}
          paused={!playing}
          playInBackground={false}
          ignoreSilentSwitch="ignore"
          progressUpdateInterval={250}
          onLoad={event => {
            setLoading(false);
            if (event.duration > 0) {
              setDuration(event.duration);
            }
          }}
          onProgress={event => {
            setLoading(false);
            setPosition(event.currentTime);
          }}
          onEnd={() => {
            setPlaying(false);
            setPosition(0);
            player.current?.seek(0);
          }}
          onError={() => {
            setLoading(false);
            onError();
          }}
          style={styles.hiddenPlayer}
        />
      ) : null}
    </View>
  );
};

const MicGlyph = ({ size, color }: { size: number; color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={9} y={3} width={6} height={11} rx={3} fill={color} />
    <Path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
  </Svg>
);

const sizeOf = (bytes?: number) => {
  if (!bytes) {
    return '';
  }
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

const TICK_GREY = '#8A97AD';
const TICK_BLUE = '#2F80ED';

/**
 * WhatsApp-style ticks on my messages: one grey tick = sent (the other person is offline), two grey
 * ticks = reached their phone, two blue ticks = they read it.
 */
const MessageTicks: React.FC<{ size: number; state: 'sent' | 'delivered' | 'read'; grey?: string }> = ({
  size,
  state,
  grey = TICK_GREY,
}) => {
  const color = state === 'read' ? TICK_BLUE : grey;
  if (state === 'sent') {
    return (
      <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
        <Path d="M3 11l5 5L17 4" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    );
  }
  return (
    <Svg width={size * 1.4} height={size} viewBox="0 0 28 20" fill="none">
      <Path d="M2 11l5 5L17 4" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M11 14l2.5 2.5L25 4" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
};

/** "last seen today at 5:30 PM" / "yesterday at …" / "12 Dec at …". */
const lastSeenLabel = (at: number, t: (key: string) => string) => {
  const time = timeOf(at);
  if (dayKey(at) === dayKey(Date.now())) {
    return `${t('last seen today at')} ${time}`;
  }
  if (dayKey(at) === dayKey(Date.now() - 24 * 60 * 60 * 1000)) {
    return `${t('last seen yesterday at')} ${time}`;
  }
  const date = new Date(at);
  return `${t('last seen')} ${date.getDate()} ${MONTHS[date.getMonth()]} ${t('at')} ${time}`;
};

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

/** The little corner tail on the first bubble of a run, like WhatsApp. */
const BubbleTail: React.FC<{ mine: boolean; width: number; color: string }> = ({ mine, width, color }) => (
  <Svg
    width={width}
    height={width * 1.25}
    viewBox="0 0 8 10"
    style={[styles.tail, mine ? { right: -width + 1 } : { left: -width + 1 }]}
  >
    <Path d={mine ? 'M0 0H6.6C7.6 0 8 1 7.3 1.7L0 10Z' : 'M8 0H1.4C0.4 0 0 1 0.7 1.7L8 10Z'} fill={color} />
  </Svg>
);

const SmileyIcon: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={1.8} />
    <Circle cx="9" cy="10" r="1.2" fill={color} />
    <Circle cx="15" cy="10" r="1.2" fill={color} />
    <Path d="M8 14.5c1 1.4 2.4 2.1 4 2.1s3-.7 4-2.1" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

const KeyboardIcon: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="2.5" y="6" width="19" height="12" rx="2" stroke={color} strokeWidth={1.8} />
    <Path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M8 14h8" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

/** Who the chat is with: a staff member or volunteer. */
interface Peer {
  key: string;
  name: string;
  subtitle: string;
  avatar: 'person' | 'team' | 'announcement';
  tint: string;
  tintColor: string;
  initials: string;
  /** Profile photo, when the person has one. */
  photo: string;
  /** Announcements are broadcast only. */
  readOnly?: boolean;
}

export const ConversationScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'Conversation'>>();
  const { params } = useRoute<ScreenRouteProp<'Conversation'>>();
  const { s, fst: fs, width: screenWidth } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const me = getMyUserId();
  const contacts = useTeamContacts();
  const conversations = useTeamConversations();
  const [conversationId, setConversationId] = useState(params?.conversationId);

  // The chat comes from the Messages list (conversationId) or from a contact (userId: opened or created here).
  useEffect(() => {
    if (conversationId || !params?.userId) {
      return;
    }
    openConversationWith(params.userId)
      .then(conversation => setConversationId(conversation.id))
      .catch(error => Alert.alert(t('Could not open the chat'), error?.message ?? t('Please try again.')));
  }, [conversationId, params?.userId, t]);

  useEffect(() => {
    if (contacts.length === 0) {
      refreshContacts().catch(() => {});
    }
  }, [contacts.length]);

  // The other person's latest name and profile photo from the API each time a chat opens
  // (they may have changed it since the list was loaded). Failures keep what is already shown.
  useEffect(() => {
    refreshConversations().catch(() => {});
    if (params?.userId) {
      refreshContacts().catch(() => {});
    }
  }, [params?.userId]);

  const peerPerson = useMemo(
    () =>
      conversations.find(item => item.id === conversationId)?.peer ??
      contacts.find(item => item.id === params?.userId) ??
      null,
    [conversations, contacts, conversationId, params?.userId],
  );
  const typing = usePeerTyping(conversationId);
  const peerId = peerPerson?.id ?? params?.userId;
  const presence = usePresence(peerId);
  useEffect(() => (peerId ? watchPresence(peerId) : undefined), [peerId]);

  const peer: Peer = useMemo(() => {
    const name = peerPerson?.name ?? '';
    const tint = ROLE_TINT[peerPerson?.role ?? 'staff'];
    const role = t(peerPerson?.role === 'volunteer' ? 'Volunteer' : 'Staff');
    return {
      key: peerPerson?.id ?? params?.userId ?? '',
      name,
      // Like WhatsApp: typing… > online > last seen; the role when we do not know yet.
      subtitle: typing
        ? t('typing…')
        : presence.online
        ? t('online')
        : presence.lastSeenAt
        ? lastSeenLabel(presence.lastSeenAt, t)
        : [role, peerPerson?.designation].filter(Boolean).join('  •  '),
      avatar: 'person',
      tint: tint.bg,
      tintColor: tint.color,
      initials: initialsOf(name),
      photo: toAbsoluteUrl(peerPerson?.avatarUrl ?? ''),
    };
  }, [peerPerson, params?.userId, typing, presence, t]);
  /** The photo link that would not load (also on the mirror): initials show instead. A new link is tried again. */
  const [failedPhoto, setFailedPhoto] = useState('');
  const [photoOpen, setPhotoOpen] = useState(false);
  const showPhoto = !!peer.photo && failedPhoto !== peer.photo;

  const messages = useTeamMessages(conversationId);

  useEffect(() => {
    if (conversationId) {
      loadMessages(conversationId).catch(() => {});
    }
  }, [conversationId]);

  // Everything on screen counts as read, also messages that arrive while the chat is open.
  const unreadFromPeer = messages.filter(m => m.senderId !== me && !m.readBy.includes(me)).length;
  useEffect(() => {
    if (conversationId && unreadFromPeer > 0) {
      markRead(conversationId);
    }
  }, [conversationId, unreadFromPeer]);
  const [text, setText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [repliesOpen, setRepliesOpen] = useState(false);
  /** Photo shown full screen inside the app. */
  const [viewing, setViewing] = useState<TeamMessage | null>(null);
  /** Message whose file is being downloaded to open. */
  const [opening, setOpening] = useState<string | null>(null);
  /** A PDF shown inside the app (its pages drawn by Android), like WhatsApp's preview. */
  const [pdfView, setPdfView] = useState<{ url: string; name: string; type: string; pages: PdfPage[] } | null>(null);
  const { width: windowWidth } = useWindowDimensions();
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  /** Opening the chat jumps straight to the latest message (no animation); later messages slide in. */
  const settled = useRef(false);
  const hasMessages = useRef(false);
  const toBottom = () => {
    scroller.current?.scrollToEnd({ animated: settled.current });
    if (!settled.current) {
      setTimeout(() => {
        scroller.current?.scrollToEnd({ animated: false });
        settled.current = hasMessages.current;
      }, 250);
    }
  };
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
    // `first` = first bubble of a run from the same person (gets the tail and more space above).
    const result: Array<{ type: 'day'; key: string; at: number } | { type: 'msg'; key: string; msg: TeamMessage; first: boolean }> = [];
    let lastDay = '';
    let lastSender = '';
    messages.forEach(msg => {
      const day = dayKey(msg.at);
      if (day !== lastDay) {
        result.push({ type: 'day', key: `d-${day}`, at: msg.at });
        lastDay = day;
        lastSender = '';
      }
      result.push({ type: 'msg', key: msg.id, msg, first: msg.senderId !== lastSender });
      lastSender = msg.senderId;
    });
    return result;
  }, [messages]);
  hasMessages.current = rows.length > 0;

  const open = (url: string) => Linking.openURL(url).catch(() => Alert.alert(t('Unable to open this file.')));

  /** PDFs and other files open in the phone's viewer app (downloaded first), not the browser. */
  const openFile = (msg: TeamMessage) => {
    const file = msg.file;
    if (!file?.url) {
      Alert.alert(file?.name ?? '', t('This file is not available offline.'));
      return;
    }
    if (opening) {
      return;
    }
    setOpening(msg.id);
    const real = normaliseFile(file.name, file.mimeType, 'application/octet-stream');
    const pages = real.type === 'application/pdf' ? renderPdfPages(file.url, real.name) : undefined;
    const shown = pages
      ? pages.then(list => setPdfView({ url: file.url, name: real.name, type: real.type, pages: list }))
      : openFileInApp(file.url, real.name, real.type);
    shown
      .catch((error: { code?: string }) =>
        Alert.alert(t(error?.code === 'no_app' ? 'No app found to open this file.' : 'Unable to open this file.')),
      )
      .finally(() => setOpening(null));
  };

  const failed = (error: unknown) =>
    Alert.alert(t('Could not send'), (error as { message?: string } | null)?.message || t('Please try again.'));

  const send = () => {
    const value = text.trim();
    if (!value || !conversationId) {
      return;
    }
    setText('');
    setEmojiOpen(false);
    sendText(conversationId, value).catch(error => {
      setText(value);
      failed(error);
    });
  };

  // Voice message, like WhatsApp: tap the mic, speak, then send or throw it away.
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [recLevel, setRecLevel] = useState(0);
  const recStartedAt = useRef(0);
  useEffect(() => {
    if (!recording) {
      return undefined;
    }
    const timer = setInterval(() => {
      setRecSeconds((Date.now() - recStartedAt.current) / 1000);
      recordingLevel()
        .then(setRecLevel)
        .catch(() => {});
    }, 200);
    return () => clearInterval(timer);
  }, [recording]);
  useEffect(() => () => void cancelRecording(), []);

  const startVoice = async () => {
    if (!conversationId || recording) {
      return;
    }
    if (!(await askMicPermission())) {
      Alert.alert(t('Microphone needed'), t('Allow the microphone to record a voice message.'));
      return;
    }
    Keyboard.dismiss();
    setEmojiOpen(false);
    try {
      await startRecording();
      recStartedAt.current = Date.now();
      setRecSeconds(0);
      setRecLevel(0);
      setRecording(true);
    } catch (error: any) {
      Alert.alert(t('Could not record'), error?.message ?? t('Please try again.'));
    }
  };

  const finishVoice = async (sendIt: boolean) => {
    setRecording(false);
    if (!sendIt) {
      cancelRecording();
      return;
    }
    try {
      const clip = await stopRecording();
      const seconds = Math.round(clip.durationMs / 1000);
      if (seconds < 1 || !conversationId) {
        return;
      }
      await sendFile(
        conversationId,
        { uri: clip.uri, name: `voice-${seconds}s-${Date.now()}.m4a`, type: 'audio/mp4', size: clip.size },
        me,
      );
    } catch (error: any) {
      if (error?.code !== 'too_short') {
        failed(error);
      }
    }
  };

  const onType = (value: string) => {
    setText(value);
    if (conversationId && value) {
      sendTyping(conversationId);
    }
  };

  /**
   * Photos (made smaller first), videos and PDFs show in the chat at once and upload side by side;
   * each also lands in the other person's Shared Documents.
   */
  const sendPicked = (kind: 'photo' | 'video' | 'document', source: 'camera-system' | 'gallery' | 'files') =>
    pickEvidence(kind, source, { compress: true })
      .then(files =>
        Promise.all(
          files.map(file => {
            if (!conversationId) {
              return undefined;
            }
            const fallback = kind === 'photo' ? 'image/jpeg' : kind === 'video' ? 'video/mp4' : 'application/pdf';
            const { name, type } = normaliseFile(file.name, file.mimeType, fallback);
            return sendFile(conversationId, { uri: file.uri, name, type, size: file.size }, me);
          }),
        ),
      )
      .catch(failed);

  const addPhoto = (source: 'camera-system' | 'gallery') => sendPicked('photo', source);

  const addDocument = () => sendPicked('document', 'files');

  /** Like WhatsApp: record a new video or pick one from the gallery (up to 30 seconds when recording). */
  const addVideo = () =>
    Alert.alert(t('Video'), undefined, [
      { text: t('Record video'), onPress: () => sendPicked('video', 'camera-system') },
      { text: t('Choose from gallery'), onPress: () => sendPicked('video', 'gallery') },
      { text: t('Cancel'), style: 'cancel' },
    ]);

  const addLocation = () =>
    pickEvidence('location', 'location')
      .then(async files => {
        for (const file of files) {
          const [lat, lng] = file.uri.replace('geo:', '').split('?')[0].split(',');
          if (conversationId) {
            await sendLocation(conversationId, {
              title: t('My Location'),
              subtitle: file.name,
              url: `https://www.google.com/maps?q=${lat},${lng}`,
            });
          }
        }
      })
      .catch(failed);

  /** Closes the sheet first so the system picker is not covered by the modal. */
  const afterClose = (action: () => void) => () => {
    setAttachOpen(false);
    setTimeout(action, 250);
  };

  const attachments = [
    { key: 'camera', label: 'Camera', bg: '#E5E0FA', color: '#5B3FC0', icon: CameraIcon, onPress: afterClose(() => addPhoto('camera-system')) },
    { key: 'gallery', label: 'Gallery', bg: '#FBE3EC', color: '#B83A66', icon: ImageIcon, onPress: afterClose(() => addPhoto('gallery')) },
    { key: 'video', label: 'Video', bg: '#FDE4D6', color: '#C2501B', icon: VideoIcon, onPress: afterClose(addVideo) },
    { key: 'doc', label: 'Document', bg: '#DDE8FA', color: BLUE, icon: FileTextIcon, onPress: afterClose(addDocument) },
    { key: 'loc', label: 'Location', bg: '#DFF3E6', color: '#1B7F3B', icon: PinIcon, onPress: afterClose(addLocation) },
    { key: 'reply', label: 'Quick Reply', bg: '#FFF1D6', color: '#B26A00', icon: MessageIcon, onPress: afterClose(() => setRepliesOpen(true)) },
  ];

  const renderAvatar = (size: number) => (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: peer.tint }]}>
      {peer.avatar === 'team' ? (
        <GroupIcon size={size * 0.52} color={peer.tintColor} />
      ) : peer.avatar === 'announcement' ? (
        <MegaphoneIcon size={size * 0.52} color={peer.tintColor} />
      ) : (
        // While the name is still loading the photo waits too, so the avatar does not flash first.
        <UserPhoto url={peer.name ? peer.photo : ''} size={size} label={peer.name} onFail={() => setFailedPhoto(peer.photo)} />
      )}
    </View>
  );

  const metaFont = fs(21);
  const tickSize = s(20);

  const tickState = (msg: TeamMessage): 'sent' | 'delivered' | 'read' =>
    msg.readBy.some(id => id !== me) ? 'read' : msg.deliveredTo.some(id => id !== me) ? 'delivered' : 'sent';

  /** Time and ticks; `onMedia` = drawn over a photo in white. */
  const renderMeta = (msg: TeamMessage, mine: boolean, onMedia = false) => (
    <View style={styles.metaRow}>
      <Text allowFontScaling={false} style={[styles.time, onMedia && styles.timeOnMedia, { fontSize: metaFont }]}>
        {timeOf(msg.at)}
      </Text>
      {mine ? (
        <View style={{ marginLeft: s(5) }}>
          {msg.pending ? (
            <ClockIcon size={tickSize * 0.85} color={onMedia ? '#FFFFFF' : TICK_GREY} />
          ) : (
            <MessageTicks size={tickSize} state={tickState(msg)} grey={onMedia ? '#FFFFFF' : TICK_GREY} />
          )}
        </View>
      ) : null}
    </View>
  );

  const renderBubble = (msg: TeamMessage, first: boolean) => {
    const mine = msg.senderId === me;
    const bg = mine ? MINE : THEIRS;
    const padX = s(16);
    const padTop = s(10);
    const padBottom = s(8);
    const isVoice = !msg.removed && msg.kind === 'file' && isVoiceFile(msg.file);
    const isVideo = !isVoice && !msg.removed && msg.kind === 'file' && isVideoFile(msg.file);
    // Photos and videos: picture fills the bubble, time drawn over it.
    const isImage = !msg.removed && !!msg.file && (msg.kind === 'image' || isVideo);
    const isText = msg.removed || msg.kind === 'text' || (!msg.file && !msg.location);

    let content: React.ReactNode;
    if (msg.removed) {
      content = (
        <Text allowFontScaling={false} style={[styles.bubbleText, styles.textPart, styles.removed, { fontSize: fs(28), lineHeight: fs(38) }]}>
          {t('This file was removed')}
        </Text>
      );
    } else if (msg.kind === 'location' && msg.location) {
      const { title, subtitle, url } = msg.location;
      content = (
        <TouchableOpacity activeOpacity={0.85} onPress={() => open(url)} accessibilityRole="button">
          <View style={[styles.mapBox, { width: mediaWidth, height: mediaWidth * 0.5, borderRadius: s(12) }]}>
            <MapThumb width={mediaWidth} height={mediaWidth * 0.5} />
          </View>
          <View style={{ width: mediaWidth, paddingHorizontal: s(8), paddingTop: s(8) }}>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.locationTitle, { fontSize: fs(27) }]}>
              {title}
            </Text>
            <Text allowFontScaling={false} numberOfLines={2} style={[styles.subText, { fontSize: fs(23), marginTop: s(2) }]}>
              {subtitle}
            </Text>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.linkText, { fontSize: fs(23), marginTop: s(4) }]}>
              {t('View on Map')}
            </Text>
          </View>
        </TouchableOpacity>
      );
    } else if (isVoice && msg.file) {
      content = <VoiceBubble url={msg.file.url} name={msg.file.name} pending={msg.pending} mine={mine} width={mediaWidth} s={s} fs={fs} />;
    } else if (isVideo && msg.file) {
      const poster = videoPoster(msg.file.url);
      const box = { width: mediaWidth, height: mediaWidth * 0.75, borderRadius: s(12) };
      content = (
        <TouchableOpacity
          activeOpacity={0.9}
          disabled={msg.pending}
          onPress={() => setViewing(msg)}
          accessibilityRole="button"
          accessibilityLabel={msg.file.name}
          style={[styles.videoBox, box]}
        >
          {poster ? <ChatImage url={poster} style={box} resizeMode="cover" /> : null}
          <View style={[styles.playCircle, { width: s(96), height: s(96), borderRadius: s(48) }]}>
            {msg.pending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Svg width={s(44)} height={s(44)} viewBox="0 0 24 24">
                <Path d="M8 5.5v13l11-6.5z" fill="#FFFFFF" />
              </Svg>
            )}
          </View>
          {msg.file.size ? (
            <Text allowFontScaling={false} style={[styles.videoSize, { fontSize: metaFont, left: s(12), bottom: s(10) }]}>
              {sizeOf(msg.file.size)}
            </Text>
          ) : null}
        </TouchableOpacity>
      );
    } else if (msg.kind === 'file' && msg.file) {
      const { size } = msg.file;
      const name = readableName(msg.file.name);
      const ext = (name.split('.').pop() ?? 'FILE').slice(0, 4).toUpperCase();
      content = (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => openFile(msg)}
          disabled={msg.pending}
          accessibilityRole="button"
          style={{ width: mediaWidth }}
        >
          <View style={[styles.fileCard, mine ? styles.fileCardMine : styles.fileCardTheirs, { borderRadius: s(10), padding: s(12) }]}>
            <View style={[styles.fileIcon, { width: s(50), height: s(60), borderRadius: s(6) }]}>
              <Text allowFontScaling={false} style={[styles.fileIconText, { fontSize: fs(15) }]}>
                {ext}
              </Text>
            </View>
            <Text allowFontScaling={false} numberOfLines={2} style={[styles.fileName, { fontSize: fs(25), marginLeft: s(12) }]}>
              {name}
            </Text>
            {opening === msg.id || msg.pending ? (
              <ActivityIndicator size="small" color={BLUE} style={{ width: s(40) }} />
            ) : (
            <Svg width={s(40)} height={s(40)} viewBox="0 0 24 24" fill="none">
              <Circle cx="12" cy="12" r="10" stroke={META} strokeWidth={1.4} />
              <Path d="M12 7v8m0 0l-3.5-3.5M12 15l3.5-3.5" stroke={META} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            )}
          </View>
          <Text allowFontScaling={false} style={[styles.subText, { fontSize: metaFont, marginTop: s(6), marginLeft: s(4) }]}>
            {[ext, sizeOf(size)].filter(Boolean).join(' • ')}
          </Text>
        </TouchableOpacity>
      );
    } else if (isImage && msg.file) {
      const uri = msg.file.url;
      content = (
        <TouchableOpacity activeOpacity={0.9} onPress={() => setViewing(msg)} accessibilityRole="button" accessibilityLabel={msg.file.name}>
          <ChatImage url={uri} style={{ width: mediaWidth, height: mediaWidth, borderRadius: s(12) }} resizeMode="cover" />
          {msg.pending ? (
            <View style={[styles.uploadingOverlay, { borderRadius: s(12) }]}>
              <View style={[styles.playCircle, { width: s(96), height: s(96), borderRadius: s(48) }]}>
                <ActivityIndicator color="#FFFFFF" />
              </View>
            </View>
          ) : null}
        </TouchableOpacity>
      );
    } else {
      content = (
        <Text allowFontScaling={false} style={[styles.bubbleText, styles.textPart, { fontSize: fs(29), lineHeight: fs(39) }]}>
          {msg.text}
        </Text>
      );
    }

    return (
      <View style={[styles.line, mine ? styles.lineMine : styles.lineTheirs, { marginTop: first ? s(12) : s(4) }]}>
        <View
          style={[
            styles.bubble,
            {
              backgroundColor: bg,
              maxWidth: bubbleMax,
              borderRadius: s(16),
              ...(isImage
                ? { padding: s(6) }
                : isText
                ? { paddingLeft: padX, paddingRight: padX, paddingTop: padTop, paddingBottom: padBottom }
                : { padding: s(6), paddingBottom: s(8) }),
            },
            first && (mine ? { borderTopRightRadius: 0 } : { borderTopLeftRadius: 0 }),
          ]}
        >
          {first ? <BubbleTail mine={mine} width={s(16)} color={bg} /> : null}
          {isText ? (
            // Text and time side by side; a long text pushes the time onto its own line on the right.
            <View style={styles.textWrap}>
              {content}
              <View style={{ marginLeft: s(16), marginTop: s(4) }}>{renderMeta(msg, mine)}</View>
            </View>
          ) : (
            content
          )}
          {isText ? null : isImage ? (
            <View style={[styles.metaCorner, styles.metaOnMedia, { right: s(14), bottom: s(12), borderRadius: s(10), paddingHorizontal: s(8), paddingVertical: s(2) }]}>
              {renderMeta(msg, mine, true)}
            </View>
          ) : (
            <View style={[styles.metaBelow, { marginTop: s(2), marginRight: s(8) }]}>{renderMeta(msg, mine)}</View>
          )}
        </View>
      </View>
    );
  };

  const hasText = text.trim().length > 0;
  const iconColor = BODY;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      {/* Header: back, avatar, name and online / last seen */}
      <View style={[styles.header, { paddingTop: insets.top + s(6), paddingBottom: s(10) }]}>
        <View style={[styles.headerInner, { paddingHorizontal: s(6) }]}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel={t('Back')}
            style={[styles.backButton, { paddingRight: s(4), height: s(80) }]}
          >
            <ChevronLeftIcon size={s(40)} />
            {renderAvatar(s(76))}
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.7}
            disabled={!showPhoto}
            onPress={() => setPhotoOpen(true)}
            accessibilityRole="button"
            style={[styles.flex, { marginLeft: s(16) }]}
          >
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.title, { fontSize: fs(31) }]}>
              {peer.name}
            </Text>
            {peer.subtitle ? (
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.subtitle, { fontSize: fs(22), marginTop: s(2) }]}>
                {peer.subtitle}
              </Text>
            ) : null}
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView style={[styles.flex, styles.column]} behavior="padding">
        {/* Messages */}
        <ScrollView
          ref={scroller}
          style={styles.flex}
          contentContainerStyle={{ paddingHorizontal: s(30), paddingBottom: s(14), paddingTop: s(4) }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={toBottom}
          onLayout={toBottom}
        >
          {rows.length === 0 ? (
            <View style={[styles.dayWrap, { marginTop: s(30) }]}>
              <View style={[styles.emptyChip, { borderRadius: s(14), paddingHorizontal: s(20), paddingVertical: s(10) }]}>
                <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(23) }]}>
                  {t('No messages yet. Say hello!')}
                </Text>
              </View>
            </View>
          ) : null}
          {rows.map(row =>
            row.type === 'day' ? (
              <View key={row.key} style={[styles.dayWrap, { marginTop: s(16), marginBottom: s(4) }]}>
                <View style={[styles.dayChip, { borderRadius: s(14), paddingHorizontal: s(18), paddingVertical: s(7) }]}>
                  <Text allowFontScaling={false} style={[styles.dayText, { fontSize: fs(21) }]}>
                    {dayLabel(row.at, t('Today'), t('Yesterday'))}
                  </Text>
                </View>
              </View>
            ) : (
              <View key={row.key}>{renderBubble(row.msg, row.first)}</View>
            ),
          )}
        </ScrollView>

        {/* Input bar */}
        {peer.readOnly ? (
          <View style={[styles.readOnly, { paddingVertical: s(18), paddingBottom: Math.max(insets.bottom, s(18)) }]}>
            <Text allowFontScaling={false} style={[styles.readOnlyText, { fontSize: fs(21) }]}>
              {t('Only admins can send messages.')}
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.inputBar,
              {
                paddingHorizontal: s(12),
                paddingTop: s(8),
                paddingBottom: emojiOpen ? s(8) : keyboardOpen ? s(10) : Math.max(insets.bottom, s(10)),
                columnGap: s(8),
              },
            ]}
          >
            {recording ? (
              <View style={[styles.inputBox, { minHeight: s(92), borderRadius: s(46), paddingHorizontal: s(18) }]}>
                <TouchableOpacity
                  onPress={() => finishVoice(false)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityRole="button"
                  accessibilityLabel={t('Delete')}
                  style={[styles.inputIcon, { height: s(92) }]}
                >
                  <Svg width={s(44)} height={s(44)} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"
                      stroke="#D0342C"
                      strokeWidth={1.9}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </TouchableOpacity>
                <View
                  style={[
                    styles.recDot,
                    { width: s(22), height: s(22), borderRadius: s(11), marginLeft: s(22), opacity: Math.round(recSeconds * 2) % 2 ? 0.35 : 1 },
                  ]}
                />
                <Text allowFontScaling={false} style={[styles.recTime, { fontSize: fs(30), marginLeft: s(14) }]}>
                  {clock(recSeconds)}
                </Text>
                <View style={[styles.flex, styles.recBars, { marginLeft: s(20), height: s(50), columnGap: s(5) }]}>
                  {[0.5, 0.8, 1, 0.7, 0.9, 0.6, 1, 0.75, 0.55, 0.85].map((weight, index) => (
                    <View
                      key={index}
                      style={[
                        styles.recBar,
                        { width: s(6), borderRadius: s(3), height: s(8) + s(42) * Math.min(1, recLevel * 1.6) * weight },
                      ]}
                    />
                  ))}
                </View>
              </View>
            ) : (
            <View style={[styles.inputBox, { minHeight: s(92), borderRadius: s(46), paddingHorizontal: s(18) }]}>
              <TouchableOpacity
                onPress={() => {
                  if (!emojiOpen) {
                    Keyboard.dismiss();
                  }
                  setEmojiOpen(value => !value);
                }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Emoji"
                style={[styles.inputIcon, { height: s(92) }]}
              >
                {emojiOpen ? <KeyboardIcon size={s(46)} color={iconColor} /> : <SmileyIcon size={s(46)} color={iconColor} />}
              </TouchableOpacity>
              <TextInput
                allowFontScaling={false}
                value={text}
                onChangeText={onType}
                onFocus={() => setEmojiOpen(false)}
                placeholder={t('Type a message...')}
                placeholderTextColor="#8A97AD"
                multiline
                style={[styles.input, { fontSize: fs(30), marginHorizontal: s(12), maxHeight: s(200), paddingVertical: s(14) }]}
              />
              <TouchableOpacity
                onPress={() => setAttachOpen(true)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel={t('Attach')}
                style={[styles.inputIcon, { height: s(92) }]}
              >
                <Svg width={s(44)} height={s(44)} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M21 11l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8L13.2 3.2a3.7 3.7 0 0 1 5.2 5.2L9.8 17a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9"
                    stroke={iconColor}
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
                  style={[styles.inputIcon, { height: s(92), marginLeft: s(20) }]}
                >
                  <CameraIcon size={s(44)} color={iconColor} />
                </TouchableOpacity>
              ) : null}
            </View>
            )}
            {!hasText && !recording && voiceSupported ? (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={startVoice}
                accessibilityRole="button"
                accessibilityLabel={t('Record voice message')}
                style={[styles.sendButton, { width: s(92), height: s(92), borderRadius: s(46) }]}
              >
                <MicGlyph size={s(44)} color="#FFFFFF" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={recording ? () => finishVoice(true) : send}
                disabled={!hasText && !recording}
                accessibilityRole="button"
                accessibilityState={{ disabled: !hasText && !recording }}
                accessibilityLabel={t('Send')}
                style={[styles.sendButton, { width: s(92), height: s(92), borderRadius: s(46) }]}
              >
                <Svg width={s(42)} height={s(42)} viewBox="0 0 24 24">
                  <Path d="M3.4 20.4l17.45-7.48a1 1 0 0 0 0-1.84L3.4 3.6a.99.99 0 0 0-1.39.91L2 9.12c0 .5.37.93.87.99L17 12 2.87 13.88c-.5.07-.87.5-.87 1l.01 4.61c0 .71.73 1.2 1.39.91z" fill="#FFFFFF" />
                </Svg>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Emoji tray sits under the input bar, in place of the keyboard */}
        {emojiOpen && !peer.readOnly ? (
          <View style={[styles.emojiTray, { paddingHorizontal: s(14), paddingTop: s(8), paddingBottom: Math.max(insets.bottom, s(12)) }]}>
            {EMOJIS.map(emoji => (
              <TouchableOpacity
                key={emoji}
                onPress={() => setText(value => value + emoji)}
                style={[styles.emojiButton, { width: '16.66%', paddingVertical: s(12) }]}
                accessibilityRole="button"
              >
                <Text allowFontScaling={false} style={{ fontSize: fs(40) }}>
                  {emoji}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
      </KeyboardAvoidingView>

      {/* PDF viewer: the pages inside the app; "Open with" hands the file to another app */}
      <Modal visible={!!pdfView} animationType="slide" statusBarTranslucent onRequestClose={() => setPdfView(null)}>
        <View style={styles.pdfViewer}>
          <StatusBar barStyle="light-content" />
          <View style={[styles.pdfBar, { paddingTop: insets.top + s(10), paddingHorizontal: s(16), paddingBottom: s(14) }]}>
            <TouchableOpacity
              onPress={() => setPdfView(null)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
              accessibilityLabel={t('Close')}
            >
              <ChevronLeftIcon size={s(42)} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={[styles.flex, { marginLeft: s(16) }]}>
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.viewerTitle, { fontSize: fs(27) }]}>
                {pdfView?.name}
              </Text>
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.viewerSub, { fontSize: fs(21) }]}>
                {`${pdfView?.pages.length ?? 0} ${t('pages')}`}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() =>
                pdfView &&
                openFileWith(pdfView.url, pdfView.name, pdfView.type).catch(() => Alert.alert(t('No app found to open this file.')))
              }
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
              style={[styles.pdfOpenWith, { paddingHorizontal: s(16), paddingVertical: s(8), borderRadius: s(20) }]}
            >
              <Text allowFontScaling={false} style={[styles.viewerTitle, { fontSize: fs(22) }]}>
                {t('Open with')}
              </Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: s(12), paddingBottom: insets.bottom + s(24) }} maximumZoomScale={4}>
            {pdfView?.pages.map(page => {
              const w = windowWidth - s(24);
              return (
                <Image
                  key={page.uri}
                  source={{ uri: page.uri }}
                  style={[styles.pdfPage, { width: w, height: (w * page.height) / page.width, marginBottom: s(12) }]}
                  resizeMode="contain"
                />
              );
            })}
          </ScrollView>
        </View>
      </Modal>

      {/* Photo viewer: full screen inside the app, like WhatsApp */}
      <Modal visible={!!viewing} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setViewing(null)}>
        <View style={styles.viewer}>
          <StatusBar barStyle="light-content" />
          {viewing?.file && isVideoFile(viewing.file) ? (
            <ChatVideo url={viewing.file.url} style={styles.viewerImage} resizeMode="contain" controls paused={false} />
          ) : viewing?.file ? (
            <ChatImage url={viewing.file.url} style={styles.viewerImage} resizeMode="contain" accessibilityLabel={viewing.file.name} />
          ) : null}
          <View style={[styles.viewerBar, { paddingTop: insets.top + s(10), paddingHorizontal: s(16), paddingBottom: s(14) }]}>
            <TouchableOpacity
              onPress={() => setViewing(null)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
              accessibilityLabel={t('Close')}
            >
              <ChevronLeftIcon size={s(42)} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={[styles.flex, { marginLeft: s(16) }]}>
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.viewerTitle, { fontSize: fs(29) }]}>
                {viewing?.senderId === me ? t('You') : peer.name}
              </Text>
              {viewing ? (
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.viewerSub, { fontSize: fs(22) }]}>
                  {`${dayLabel(viewing.at, t('Today'), t('Yesterday'))}, ${timeOf(viewing.at)}`}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      </Modal>

      {/* Attachment sheet */}
      {/* Profile photo, big, like WhatsApp */}
      <Modal visible={photoOpen && showPhoto} transparent animationType="fade" onRequestClose={() => setPhotoOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setPhotoOpen(false)} style={styles.photoViewer}>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.photoName, { top: insets.top + s(30), left: s(36), right: s(36), fontSize: fs(32) }]}>
            {peer.name}
          </Text>
          <ChatImage url={peer.photo} style={{ width: screenWidth, height: screenWidth }} resizeMode="cover" />
        </TouchableOpacity>
      </Modal>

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
                    setRepliesOpen(false);
                    if (conversationId) {
                      sendText(conversationId, reply).catch(failed);
                    }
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
  backButton: { flexDirection: 'row', alignItems: 'center' },
  title: { fontFamily: typography.fonts.bold, color: NAVY },
  subtitle: { fontFamily: typography.fonts.regular, color: BODY },
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photoViewer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center' },
  photoName: { color: '#FFFFFF', fontFamily: typography.fonts.semibold, position: 'absolute' },
  initials: { fontFamily: typography.fonts.bold },
  emptyChip: { backgroundColor: '#D9E3F2' },
  empty: { fontFamily: typography.fonts.regular, color: BODY, textAlign: 'center' },
  dayWrap: { alignItems: 'center' },
  dayChip: { backgroundColor: '#D9E3F2' },
  dayText: { fontFamily: typography.fonts.medium, color: NAVY },
  line: { flexDirection: 'row' },
  lineMine: { justifyContent: 'flex-end' },
  lineTheirs: { justifyContent: 'flex-start' },
  bubble: {
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.08,
    shadowRadius: 1,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  tail: { position: 'absolute', top: 0 },
  bubbleText: { fontFamily: typography.fonts.regular, color: NAVY },
  textWrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'flex-end' },
  textPart: { flexShrink: 1 },
  removed: { fontStyle: 'italic', color: META },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  metaCorner: { position: 'absolute' },
  metaOnMedia: { backgroundColor: 'rgba(0,0,0,0.3)' },
  metaBelow: { alignSelf: 'flex-end' },
  time: { fontFamily: typography.fonts.regular, color: META },
  timeOnMedia: { color: '#FFFFFF' },
  subText: { fontFamily: typography.fonts.regular, color: META },
  linkText: { fontFamily: typography.fonts.medium, color: BLUE },
  mapBox: { overflow: 'hidden' },
  locationTitle: { fontFamily: typography.fonts.semibold, color: NAVY },
  fileCard: { flexDirection: 'row', alignItems: 'center' },
  fileCardMine: { backgroundColor: 'rgba(0,0,0,0.05)' },
  fileCardTheirs: { backgroundColor: '#F2F6FC' },
  fileIcon: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#E53935' },
  fileIconText: { fontFamily: typography.fonts.bold, color: '#FFFFFF' },
  fileName: { flex: 1, fontFamily: typography.fonts.medium, color: NAVY, marginRight: 8 },
  emojiTray: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E1E8F4' },
  emojiButton: { alignItems: 'center' },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end' },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D6E1F5',
  },
  inputIcon: { justifyContent: 'center' },
  recDot: { backgroundColor: '#E53935', alignSelf: 'center' },
  recTime: { color: '#1F2A3D', fontFamily: typography.fonts.semibold, fontVariant: ['tabular-nums'], alignSelf: 'center' },
  recBars: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center' },
  recBar: { backgroundColor: '#1E56A0' },
  voiceRow: { flexDirection: 'row', alignItems: 'center' },
  voicePlay: { alignItems: 'center', justifyContent: 'center' },
  voiceTrack: { backgroundColor: '#C9D3E3', justifyContent: 'center' },
  voiceFill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  voiceKnob: { position: 'absolute' },
  voiceMeta: { flexDirection: 'row', alignItems: 'center' },
  voiceTime: { color: '#5B6B82' },
  hiddenPlayer: { width: 0, height: 0 },
  input: { flex: 1, padding: 0, fontFamily: typography.fonts.regular, color: NAVY, textAlignVertical: 'center' },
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
  viewer: { flex: 1, backgroundColor: '#000000', justifyContent: 'center' },
  videoBox: { backgroundColor: '#1F2C3A', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  playCircle: { position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.45)' },
  uploadingOverlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.25)' },
  videoSize: { position: 'absolute', fontFamily: typography.fonts.medium, color: '#FFFFFF' },
  viewerImage: { width: '100%', height: '100%' },
  pdfViewer: { flex: 1, backgroundColor: '#525659' },
  pdfBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1F2C3A' },
  pdfOpenWith: { backgroundColor: 'rgba(255,255,255,0.16)' },
  pdfPage: { backgroundColor: '#FFFFFF' },
  viewerBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.45)' },
  viewerTitle: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
  viewerSub: { fontFamily: typography.fonts.regular, color: 'rgba(255,255,255,0.8)' },
});
