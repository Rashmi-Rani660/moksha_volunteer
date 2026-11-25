import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  PermissionsAndroid,
  Platform,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Geolocation from '@react-native-community/geolocation';
import { Camera, useCameraDevice, useCameraPermission, useMicrophonePermission } from 'react-native-vision-camera';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { BottomTabBar, useTabBarHeight } from '../../../components/navigation/BottomTabBar';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { ChevronLeftIcon, ChevronRightIcon, MessageIcon, PinIcon } from '../../tasks/components/TaskIcons';
import { InfoIcon } from '../../profile/ProfileIcons';
import { initialsOf } from '../data';
import { sendMessage } from '../chatStore';
import { PersonIcon } from '../../profile/ProfileIcons';
import { useFamilyCases } from '../store';
import { LiveComment, formatClock, saveLiveEvent } from '../liveStore';
import {
  startLiveStream,
  fetchLiveRoom,
  postLiveComment,
  endLiveStream,
} from '../services/liveStreamApiService';
import {
  ArrowShareIcon,
  WhatsAppIcon,
  ExpandIcon,
  FamilyIcon,
  FlipCameraIcon,
  HeartIcon,
  LiveIcon,
  MapFoldIcon,
  MicIcon,
  PauseIcon,
  PlayIcon,
  RecordVideoIcon,
  SendIcon,
  SignalIcon,
  TargetIcon,
  ThumbUpIcon,
  VolumeIcon,
  EyeIcon,
} from '../FamilyIcons';

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';
const GREEN = '#1B7F3B';
const RED = '#E53935';
const MAX_CONTENT_WIDTH = 820;
const COMPACT_WIDTH = 330;
/** Comments shown at once; the rest sit behind 'View All'. */
const COLLAPSED_COMMENTS = 3;

/**
 * There is no streaming service connected yet, so the audience (viewers, likes, comments, shares)
 * is simulated to show how the screen behaves. Set this to false to keep every counter at zero
 * until a real service (Agora, Mux, LiveKit...) is wired in.
 */
const SIMULATE_AUDIENCE = true;

const EVENT_TYPES = ['Cremation Ceremony', 'Asthi Visarjan', 'Pooja & Rituals'];

const CANNED: Array<{ name: string; role?: string; text: string }> = [
  { name: 'Vikram Kumar', role: 'Family', text: '🙏 Dhanyavad team, kriya vidhi ka ant tak live dikhayen.' },
  { name: 'Suman Patel', text: 'Kya asthi sangrah bhi live hoga?' },
  { name: 'Rajesh Dubey', role: 'Family', text: 'Bahut sahayata mili, poori team ka dhanyavad.' },
  { name: 'Anita Verma', text: 'Purohit ji se ek prashna hai, agla vidhi kya hai?' },
  { name: 'Mohit Sharma', role: 'Family', text: 'Hum sab saath hain. 🙏' },
  { name: 'Neha Gupta', text: 'Awaaz saaf aa rahi hai, dhanyavad.' },
  { name: 'Sanjay Mishra', role: 'Family', text: 'Kripya thoda zoom kijiye.' },
  { name: 'Pooja Singh', text: 'Om Shanti. 🕊️' },
];

const VIEWER_NAMES = [
  'Vikram Kumar', 'Suman Patel', 'Rajesh Dubey', 'Anita Verma', 'Mohit Sharma', 'Neha Gupta', 'Sanjay Mishra',
  'Pooja Singh', 'Amit Yadav', 'Kavita Rao', 'Deepak Joshi', 'Rekha Nair', 'Arun Tiwari', 'Meena Kapoor',
];

const AVATAR_COLORS = [
  { bg: '#DDE8FA', fg: '#1E56A0' },
  { bg: '#FBE3EC', fg: '#B83A66' },
  { bg: '#DFF3E6', fg: '#1B7F3B' },
  { bg: '#E5E0FA', fg: '#5B3FC0' },
  { bg: '#FFF1D6', fg: '#B26A00' },
];

const timeOf = (at: number) => {
  const date = new Date(at);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12 < 10 ? '0' : ''}${hour12}:${minutes < 10 ? '0' : ''}${minutes} ${hours >= 12 ? 'PM' : 'AM'}`;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dateTimeOf = (at: number) => {
  const date = new Date(at);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}, ${timeOf(at)}`;
};

const coordsLabel = (lat: number, lng: number) =>
  `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? 'E' : 'W'}`;

type Tab = 'comments' | 'viewers' | 'details';
type Connection = 'stable' | 'weak' | 'offline';

interface Viewer {
  id: string;
  name: string;
  role?: string;
  joinedAt: number;
}

/** Audio button icon: moving sound bars while the microphone is on, the muted mic when it is off. */
const AudioWave: React.FC<{ size: number; muted: boolean }> = ({ size, muted }) => {
  const bars = useRef([0, 1, 2, 3, 4].map(() => new Animated.Value(0.35))).current;
  useEffect(() => {
    if (muted) {
      bars.forEach(bar => bar.setValue(0.35));
      return;
    }
    const loops = bars.map((bar, index) => {
      const duration = 380 + index * 110;
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(bar, { toValue: 1, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(bar, { toValue: 0.3, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ]),
      );
      loop.start();
      return loop;
    });
    return () => loops.forEach(loop => loop.stop());
  }, [muted, bars]);

  if (muted) {
    return <MicIcon size={size} color={NAVY} muted />;
  }
  const barWidth = Math.max(4, size * 0.11);
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', columnGap: barWidth * 0.8 }}>
      {bars.map((bar, index) => (
        <Animated.View
          key={index}
          style={{ width: barWidth, height: size * 0.9, borderRadius: barWidth / 2, backgroundColor: BLUE, transform: [{ scaleY: bar }] }}
        />
      ))}
    </View>
  );
};

export const LiveStreamScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'LiveStream'>>();
  const { params } = useRoute<ScreenRouteProp<'LiveStream'>>();
  const { s, fst: fs, width: screenWidth } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const focused = useIsFocused();
  const cases = useFamilyCases();

  // The case comes from Family Support, which opens this screen only after a case is chosen.
  const caseIndex = Math.max(cases.findIndex(item => item.id === params?.caseId), 0);
  const [eventType, setEventType] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'live'>('ready');
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [recording, setRecording] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [position, setPosition] = useState<'back' | 'front'>('back');
  const [elapsed, setElapsed] = useState(0);
  const [tab, setTab] = useState<Tab>('comments');
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [boxWidth, setBoxWidth] = useState(Math.min(screenWidth, MAX_CONTENT_WIDTH));
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // Audience
  const [liveViewers, setLiveViewers] = useState(0);
  const [totalViewers, setTotalViewers] = useState(0);
  const [likes, setLikes] = useState(0);
  const [shares, setShares] = useState(0);
  const [comments, setComments] = useState<LiveComment[]>([]);
  const [viewers, setViewers] = useState<Viewer[]>([]);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [myLike, setMyLike] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const likePop = useRef(new Animated.Value(1)).current;
  const [draft, setDraft] = useState('');
  const joinLog = useRef<number[]>([]);
  const commentScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // Device
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [connection, setConnection] = useState<Connection>('stable');
  const camera = useRef<Camera>(null);
  const recordedUri = useRef<string | undefined>(undefined);
  const recordingDone = useRef<Promise<void> | null>(null);
  const startedAt = useRef(0);
  const ended = useRef(false);
  const liveShareUrl = useRef<string | undefined>(undefined);
  const backendSessionId = useRef<string | undefined>(undefined);

  const cameraPermission = useCameraPermission();
  const micPermission = useMicrophonePermission();
  const device = useCameraDevice(position);

  const current = cases[caseIndex];
  const compact = boxWidth < COMPACT_WIDTH;
  const live = phase === 'live';
  const title = EVENT_TYPES[eventType];
  const lastFive = joinLog.current.filter(at => at > Date.now() - 5 * 60 * 1000).length;

  /* ---------- permissions, GPS, connection ---------- */

  useEffect(() => {
    if (!cameraPermission.hasPermission) {
      cameraPermission.requestPermission();
    }
    if (!micPermission.hasPermission) {
      micPermission.requestPermission();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    const locate = async () => {
      if (Platform.OS === 'android') {
        const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
        if (result !== PermissionsAndroid.RESULTS.GRANTED) {
          return;
        }
      }
      Geolocation.getCurrentPosition(
        ({ coords: c }) => !cancelled && setCoords({ lat: c.latitude, lng: c.longitude }),
        () => undefined,
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 },
      );
    };
    locate();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const started = Date.now();
      try {
        await fetch('https://clients3.google.com/generate_204', { method: 'HEAD', signal: controller.signal });
        if (!cancelled) {
          setConnection(Date.now() - started > 1500 ? 'weak' : 'stable');
        }
      } catch {
        if (!cancelled) {
          setConnection('offline');
        }
      } finally {
        clearTimeout(timer);
      }
    };
    check();
    const interval = setInterval(check, 10000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  /* ---------- clock and simulated audience ---------- */

  useEffect(() => {
    if (!live || paused) {
      return undefined;
    }
    const interval = setInterval(() => setElapsed(value => value + 1), 1000);
    return () => clearInterval(interval);
  }, [live, paused]);

  const cannedIndex = useRef(0);

  useEffect(() => {
    if (!live || paused || !SIMULATE_AUDIENCE) {
      return undefined;
    }
    const interval = setInterval(() => {
      const joins = Math.floor(Math.random() * 5);
      if (joins > 0) {
        const now = Date.now();
        for (let i = 0; i < joins; i += 1) {
          joinLog.current.push(now);
        }
        setTotalViewers(value => value + joins);
        setViewers(list => {
          const added: Viewer[] = Array.from({ length: joins }, (_, i) => {
            const index = (list.length + i) % VIEWER_NAMES.length;
            return { id: `v${now}${i}`, name: VIEWER_NAMES[index], role: index % 3 === 0 ? 'Family' : undefined, joinedAt: now };
          });
          return [...list, ...added].slice(-60);
        });
      }
      setLiveViewers(value => Math.max(0, value + joins - (Math.random() < 0.25 ? 1 : 0)));
      if (Math.random() < 0.45) {
        setLikes(value => value + 1 + Math.floor(Math.random() * 2));
      }
      if (Math.random() < 0.08) {
        setShares(value => value + 1);
      }
      if (Math.random() < 0.28) {
        const item = CANNED[cannedIndex.current % CANNED.length];
        cannedIndex.current += 1;
        setComments(list => [...list, { id: `c${Date.now()}`, name: item.name, role: item.role, text: item.text, at: Date.now() }]);
      }
    }, 2500);
    return () => clearInterval(interval);
  }, [live, paused]);

  useEffect(() => {
    if (tab === 'comments' && commentsOpen) {
      setTimeout(() => commentScroll.current?.scrollToEnd({ animated: true }), 60);
    }
  }, [comments.length, tab, commentsOpen]);

  /* ---------- live room polling & backend sync ---------- */

  useEffect(() => {
    if (!live || paused) {
      return undefined;
    }
    const caseKey = current?.id || current?.caseNo;
    if (!caseKey) {
      return undefined;
    }

    const syncRoom = async () => {
      try {
        const room = await fetchLiveRoom(caseKey);
        if (room.shareUrl && !liveShareUrl.current) {
          liveShareUrl.current = room.shareUrl;
        }
        if (room.comments && room.comments.length > 0) {
          setComments(prev => {
            const existingIds = new Set(prev.map(c => c.id));
            const fresh = room.comments.filter(c => !existingIds.has(c.id));
            if (fresh.length > 0) {
              return [...prev, ...fresh];
            }
            return prev;
          });
        }
        if (room.totalViewers > 0) {
          setTotalViewers(v => Math.max(v, room.totalViewers));
        }
        if (room.likes > 0) {
          setLikes(l => Math.max(l, room.likes));
        }
        if (room.shares > 0) {
          setShares(s => Math.max(s, room.shares));
        }
      } catch {
        // Silently preserve local state if backend unreachable
      }
    };

    syncRoom();
    const interval = setInterval(syncRoom, 7000);
    return () => clearInterval(interval);
  }, [live, paused, current]);

  /* ---------- actions ---------- */

  const startRecording = () => {
    if (!camera.current || recording) {
      return;
    }
    recordingDone.current = new Promise<void>(resolve => {
      camera.current?.startRecording({
        onRecordingFinished: video => {
          recordedUri.current = `file://${video.path}`;
          setRecording(false);
          resolve();
        },
        onRecordingError: error => {
          setRecording(false);
          Alert.alert(t('Upload failed'), error.message);
          resolve();
        },
      });
    });
    setRecording(true);
  };

  const stopRecording = async () => {
    if (!recording) {
      return;
    }
    await camera.current?.stopRecording();
    await recordingDone.current;
  };

  const toggleRecord = () => {
    if (!live) {
      Alert.alert(t('Record'), t('Go live first to record the stream.'));
      return;
    }
    if (recording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const goLive = () => {
    if (!cameraPermission.hasPermission || !device) {
      Alert.alert(t('Camera error'), t('Permission was denied. Please allow access and try again.'));
      return;
    }
    startedAt.current = Date.now();
    ended.current = false;
    recordedUri.current = undefined;
    liveShareUrl.current = undefined;
    backendSessionId.current = undefined;
    joinLog.current = [];
    cannedIndex.current = 0;
    setElapsed(0);
    setPaused(false);
    setLiveViewers(0);
    setTotalViewers(0);
    setLikes(0);
    setShares(0);
    setComments([]);
    setViewers([]);
    setLiked({});
    setMyLike(false);
    setTab('comments');
    setCommentsOpen(false);
    setPhase('live');

    const caseKey = current?.id || current?.caseNo;
    if (caseKey) {
      startLiveStream(caseKey, { streamTitle: title, place: current?.place })
        .then(session => {
          backendSessionId.current = session.id || undefined;
          if (session.shareUrl) {
            liveShareUrl.current = session.shareUrl;
          }
        })
        .catch(() => {
          // Graceful fallback to local broadcast mode
        });
    }
  };

  const togglePause = async () => {
    if (!paused && recording) {
      await stopRecording();
    }
    setPaused(value => !value);
  };

  const endStream = useCallback(async () => {
    if (ended.current) {
      return;
    }
    ended.current = true;
    await stopRecording();

    const caseKey = current?.id || current?.caseNo;
    if (caseKey) {
      endLiveStream(caseKey, {
        durationSec: elapsed,
        totalViewers,
        uniqueViewers: Math.round(totalViewers * 0.72),
        likes,
        shares,
        recordedVideoUrl: recordedUri.current,
      }).catch(() => {
        // Safe to ignore on network error
      });
    }

    saveLiveEvent({
      id: `e${Date.now()}`,
      caseId: current.id,
      title: t(title),
      place: current.place,
      startedAt: startedAt.current,
      durationSec: elapsed,
      totalViewers,
      uniqueViewers: Math.round(totalViewers * 0.72),
      likes,
      shares,
      comments,
      recordedUri: recordedUri.current,
      shareUrl: liveShareUrl.current || `https://mokshasewa.org/live/${encodeURIComponent(current.caseNo || current.id)}`,
      backendId: backendSessionId.current,
      completed: false,
    });
    setPhase('ready');
    navigation.replace('LiveSummary');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, title, elapsed, totalViewers, likes, shares, comments, recording]);

  const confirmEnd = () =>
    Alert.alert(t('End Live Stream'), t('Do you want to end this live stream? It will be saved.'), [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('End Live Stream'), style: 'destructive', onPress: endStream },
    ]);

  const handleBack = useCallback(() => {
    if (phase === 'live') {
      confirmEnd();
      return true;
    }
    if (fullscreen) {
      setFullscreen(false);
      return true;
    }
    return false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, fullscreen, endStream]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
      return () => sub.remove();
    }, [handleBack]),
  );

  const onBack = () => {
    if (!handleBack()) {
      navigation.goBack();
    }
  };

  const postComment = () => {
    const text = draft.trim();
    if (!text) {
      return;
    }
    const localComment: LiveComment = { id: `me${Date.now()}`, name: 'Moksha Sewa Team', role: 'Staff', text, at: Date.now() };
    setComments(list => [...list, localComment]);
    setDraft('');

    const caseKey = current?.id || current?.caseNo;
    if (caseKey) {
      postLiveComment(caseKey, { name: 'Moksha Sewa Team', role: 'Staff', text }).catch(() => {});
    }
  };

  const openMap = () => {
    const query = coords ? `${coords.lat},${coords.lng}` : encodeURIComponent(current.place);
    Linking.openURL(`https://www.google.com/maps?q=${query}`).catch(() => Alert.alert(t('Unable to open this file.')));
  };

  const toggleLike = () => {
    setMyLike(value => {
      setLikes(count => Math.max(0, count + (value ? -1 : 1)));
      return !value;
    });
    likePop.setValue(0.6);
    Animated.spring(likePop, { toValue: 1, friction: 3, tension: 160, useNativeDriver: true }).start();
  };

  const shareText = () => {
    const link = liveShareUrl.current || `https://mokshasewa.org/live/${encodeURIComponent(current.caseNo || current.id)}`;
    return `${t('Live Event / Streaming')}: ${current.family} - ${current.place}\n${t('Join the live service on Moksha Sewa.')}\n${link}`;
  };

  /** Sends the live link to one family member, in the app chat or on WhatsApp. */
  const shareToContact = (contactId: string, phone: string, via: 'chat' | 'whatsapp') => {
    if (via === 'chat') {
      sendMessage(contactId, { kind: 'text', text: shareText() });
      setShares(count => count + 1);
      Alert.alert(t('Shared'), t('Live stream shared with the family member.'));
      return;
    }
    setShares(count => count + 1);
    Linking.openURL(`https://wa.me/91${phone}?text=${encodeURIComponent(shareText())}`).catch(() =>
      Alert.alert(t('Unable to open this file.')),
    );
  };

  const shareMore = async () => {
    try {
      const result = await Share.share({ message: shareText() });
      if (result.action === Share.sharedAction) {
        setShares(count => count + 1);
      }
    } catch {
      Alert.alert(t('Share'), t('Unable to share right now.'));
    }
  };

  /* ---------- derived layout ---------- */

  const videoHeight = Math.min(boxWidth * 0.78, 400);
  const cameraActive = focused && !paused && cameraPermission.hasPermission && !!device;
  const connectionColor = connection === 'stable' ? GREEN : connection === 'weak' ? '#B26A00' : RED;
  const connectionLabel = connection === 'stable' ? 'Stable' : connection === 'weak' ? 'Weak' : 'Offline';
  const progress = Math.min(0.15 + ((elapsed % 3600) / 3600) * 0.8, 0.95);

  const stats = [
    { key: 'viewers', value: liveViewers, label: 'Live Viewers', sub: live ? `+${lastFive} (${t('last 5 min')})` : '', icon: <FamilyIcon size={s(36)} color={BLUE} /> },
    { key: 'likes', value: likes, label: 'Likes', icon: <ThumbUpIcon size={s(34)} color={BLUE} /> },
    { key: 'comments', value: comments.length, label: 'Comments', icon: <MessageIcon size={s(34)} color="#E8801C" /> },
    { key: 'shares', value: shares, label: 'Shares', icon: <ArrowShareIcon size={s(34)} color={BLUE} /> },
  ];

  const colorFor = (name: string) => AVATAR_COLORS[name.length % AVATAR_COLORS.length];

  const renderAvatar = (name: string, size: number) => {
    const color = colorFor(name);
    return (
      <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: color.bg }]}>
        <Text allowFontScaling={false} style={[styles.initials, { fontSize: size * 0.38, color: color.fg }]}>
          {initialsOf(name)}
        </Text>
      </View>
    );
  };

  const videoBlock = (
    <View style={[styles.video, fullscreen ? styles.videoFull : { height: videoHeight }, { borderRadius: fullscreen ? 0 : s(18) }]}>
      {device && cameraPermission.hasPermission ? (
        <Camera
          ref={camera}
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={cameraActive}
          video
          audio={!muted && micPermission.hasPermission}
          onError={error => Alert.alert(t('Camera error'), error.message)}
        />
      ) : (
        <Text allowFontScaling={false} style={[styles.noCamera, { fontSize: fs(21) }]}>
          {cameraPermission.hasPermission ? t('The camera is not available on this device.') : t('Permission was denied. Please allow access and try again.')}
        </Text>
      )}
      {paused ? (
        <View style={styles.pausedOverlay}>
          <Text allowFontScaling={false} style={[styles.pausedText, { fontSize: fs(30) }]}>
            {t('Stream paused')}
          </Text>
        </View>
      ) : null}

      {/* top overlay */}
      <View style={[styles.topRow, { top: s(12), left: s(12), right: s(12) }]}>
        <View style={styles.row}>
          <View style={[styles.liveBadge, { borderRadius: s(18), paddingHorizontal: s(14), paddingVertical: s(7), backgroundColor: live ? RED : 'rgba(0,0,0,0.55)' }]}>
            {live ? <View style={[styles.liveDot, { width: s(14), height: s(14), borderRadius: s(7) }]} /> : null}
            <Text allowFontScaling={false} style={[styles.liveText, { fontSize: fs(22), marginLeft: live ? s(8) : 0 }]}>
              {live ? t('LIVE') : t('READY')}
            </Text>
          </View>
          {live ? (
            <View style={[styles.pill, { borderRadius: s(18), paddingHorizontal: s(12), paddingVertical: s(7), marginLeft: s(8) }]}>
              <EyeIcon size={s(28)} color="#FFFFFF" />
              <Text allowFontScaling={false} style={[styles.pillText, { fontSize: fs(22), marginLeft: s(6) }]}>
                {liveViewers}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={[styles.pill, { borderRadius: s(18), paddingHorizontal: s(12), paddingVertical: s(7) }]}>
          <SignalIcon size={s(26)} color={connectionColor === RED ? '#FF8A80' : '#4CD964'} />
          <Text allowFontScaling={false} style={[styles.pillText, { fontSize: fs(21), marginLeft: s(6) }]}>
            HD
          </Text>
        </View>
      </View>

      {/* Which event is running, so the staff always knows what is being streamed */}
      <View pointerEvents="none" style={[styles.eventTag, { top: s(66), left: s(12), borderRadius: s(16), paddingHorizontal: s(14), paddingVertical: s(6) }]}>
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.eventTagText, { fontSize: fs(21) }]}>
          {t(title)}
        </Text>
      </View>

      {/* Like and Share, over the video while the stream is on */}
      {live ? (
        <View style={[styles.sideActions, { right: s(12), bottom: s(78), rowGap: s(14) }]}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={toggleLike}
            accessibilityRole="button"
            accessibilityState={{ selected: myLike }}
            accessibilityLabel={t('Like')}
            style={[styles.sideButton, { width: s(64), height: s(64), borderRadius: s(32) }]}
          >
            <Animated.View style={{ transform: [{ scale: likePop }] }}>
              <HeartIcon size={s(34)} color={myLike ? RED : '#FFFFFF'} filled={myLike} />
            </Animated.View>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setShareOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('Share')}
            style={[styles.sideButton, { width: s(64), height: s(64), borderRadius: s(32) }]}
          >
            <ArrowShareIcon size={s(34)} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      ) : null}

      {/* bottom controls */}
      <View style={[styles.bottomRow, { left: s(12), right: s(12), bottom: s(10) }]}>
        {live ? (
          <TouchableOpacity onPress={togglePause} accessibilityRole="button" accessibilityLabel={paused ? t('Continue Streaming') : t('Pause Stream')} hitSlop={10}>
            {paused ? <PlayIcon size={s(40)} /> : <PauseIcon size={s(40)} />}
          </TouchableOpacity>
        ) : (
          <View style={{ width: s(40) }} />
        )}
        <TouchableOpacity onPress={() => setMuted(value => !value)} accessibilityRole="button" accessibilityLabel={t('Audio')} hitSlop={10} style={{ marginLeft: s(14) }}>
          <VolumeIcon size={s(36)} color="#FFFFFF" muted={muted} />
        </TouchableOpacity>
        <View style={[styles.track, { height: s(7), borderRadius: s(4), marginHorizontal: s(12) }]}>
          <View style={[styles.trackFill, { width: `${(live ? progress : 0) * 100}%`, borderRadius: s(4) }]} />
          {live ? (
            <View style={[styles.trackLive, { left: `${progress * 100 - 8}%`, borderRadius: s(8), paddingHorizontal: s(8), paddingVertical: s(2) }]}>
              <Text allowFontScaling={false} style={[styles.trackLiveText, { fontSize: fs(15) }]}>
                {t('LIVE')}
              </Text>
            </View>
          ) : null}
        </View>
        <TouchableOpacity onPress={() => setFullscreen(value => !value)} accessibilityRole="button" accessibilityLabel={t('Full screen')} hitSlop={10}>
          <ExpandIcon size={s(36)} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const header = (
    <View style={{ backgroundColor: '#F4F7FC' }}>
    <View style={[styles.header, { paddingTop: insets.top + s(8), paddingBottom: s(2), paddingHorizontal: s(8) }]}>
      <TouchableOpacity
        onPress={onBack}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        accessibilityRole="button"
        accessibilityLabel={t('Back')}
        style={{ width: s(50), height: s(52), alignItems: 'center', justifyContent: 'center' }}
      >
        <ChevronLeftIcon size={s(38)} />
      </TouchableOpacity>
      <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.title, styles.flex, { fontSize: fs(32), marginLeft: s(4) }]}>
        {t('Live Event / Streaming')}
      </Text>
    </View>
    </View>
  );

  if (fullscreen) {
    return (
      <View style={styles.root}>
        <StatusBar hidden />
        {videoBlock}
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />
      {header}

      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        {/* Fixed part: camera and the controls stay on screen, only the details below scroll. */}
        <View style={{ paddingHorizontal: s(14), paddingTop: s(6) }}>
          <View style={styles.content} onLayout={event => setBoxWidth(event.nativeEvent.layout.width)}>
            {videoBlock}
            {!keyboardOpen ? (
              <>
            {/* Main buttons */}
            <View style={[styles.buttons, { marginTop: s(10), columnGap: s(10), rowGap: s(10) }]}>
              {live ? (
                <>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={confirmEnd}
                    accessibilityRole="button"
                    style={[styles.outlineButton, { height: s(72), borderRadius: s(16) }]}
                  >
                    <View style={[styles.stopSquare, { width: s(26), height: s(26), borderRadius: s(5) }]} />
                    <Text allowFontScaling={false} numberOfLines={1} style={[styles.outlineText, { fontSize: fs(23), marginLeft: s(10) }]}>
                      {t('End Live Stream')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={togglePause}
                    accessibilityRole="button"
                    style={[styles.solidButton, { height: s(72), borderRadius: s(16) }]}
                  >
                    <LiveIcon size={s(34)} color="#FFFFFF" />
                    <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.solidText, { fontSize: fs(23), marginLeft: s(10) }]}>
                      {paused ? t('Continue Streaming') : t('Pause Stream')}
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={goLive}
                  accessibilityRole="button"
                  style={[styles.solidButton, { height: s(76), borderRadius: s(16) }]}
                >
                  <LiveIcon size={s(36)} color="#FFFFFF" />
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.solidText, { fontSize: fs(25), marginLeft: s(10) }]}>
                    {t('Go Live')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            {/* Stream controls */}
            <View style={[styles.controls, { marginTop: s(10), columnGap: s(8), rowGap: s(8) }]}>
              {[
                {
                  key: 'record',
                  label: recording ? t('Recording...') : t('Record'),
                  icon: <RecordVideoIcon size={s(42)} color={recording ? RED : NAVY} />,
                  active: recording,
                  onPress: toggleRecord,
                },
                {
                  key: 'audio',
                  label: `${t('Audio')} (${muted ? t('Muted') : t('On')})`,
                  icon: <AudioWave size={s(42)} muted={muted} />,
                  active: false,
                  onPress: () => setMuted(value => !value),
                },
                {
                  key: 'camera',
                  label: t('Switch Camera'),
                  icon: <FlipCameraIcon size={s(42)} color={NAVY} />,
                  active: false,
                  onPress: () => setPosition(value => (value === 'back' ? 'front' : 'back')),
                },
              ].map(item => (
                <TouchableOpacity
                  key={item.key}
                  activeOpacity={0.85}
                  onPress={item.onPress}
                  accessibilityRole="button"
                  style={[styles.control, { minHeight: s(94), borderRadius: s(16), padding: s(6), flexBasis: '22%' }, item.active && styles.controlActive]}
                >
                  {item.icon}
                  <Text allowFontScaling={false} numberOfLines={2} style={[styles.controlText, { fontSize: fs(19), marginTop: s(4) }, item.active && { color: BLUE }]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
              <View style={[styles.connection, { minHeight: s(94), borderRadius: s(16), padding: s(6), flexBasis: '22%' }]}>
                <SignalIcon size={s(42)} color={connectionColor} />
                <Text allowFontScaling={false} style={[styles.controlText, { fontSize: fs(19), marginTop: s(4) }]}>
                  {t('Connection')}
                </Text>
                <View style={styles.row}>
                  <View style={[styles.liveDot, { width: s(12), height: s(12), borderRadius: s(6), backgroundColor: connectionColor }]} />
                  <Text allowFontScaling={false} style={[styles.connectionText, { fontSize: fs(19), color: connectionColor, marginLeft: s(6) }]}>
                    {t(connectionLabel)}
                  </Text>
                </View>
              </View>
            </View>

              </>
            ) : null}
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: s(14), paddingTop: s(4), paddingBottom: keyboardOpen ? s(20) : tabBarHeight + s(20) }}
        >
          <View style={styles.content}>

            {/* Event set-up (before going live) */}
            {!live ? (
              <View style={{ marginTop: s(12) }}>
                {/* All three event types share the row equally: no side scrolling */}
                <View style={[styles.eventRow, { columnGap: s(8) }]}>
                  {EVENT_TYPES.map((name, index) => {
                    const selected = eventType === index;
                    return (
                      <TouchableOpacity
                        key={name}
                        activeOpacity={0.85}
                        onPress={() => setEventType(index)}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        style={[styles.eventChip, styles.flex, { minHeight: s(76), borderRadius: s(20), paddingHorizontal: s(8), paddingVertical: s(8), backgroundColor: selected ? NAVY : '#F1F5FD', borderColor: selected ? NAVY : '#D6E1F5' }]}
                      >
                        <Text allowFontScaling={false} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.eventChipText, { fontSize: fs(24), lineHeight: fs(29), color: selected ? '#FFFFFF' : NAVY }]}>
                          {t(name)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {/* Location */}
            <View style={[styles.locationCard, { marginTop: s(10), borderRadius: s(16), paddingVertical: s(8), paddingHorizontal: s(12) }]}>
              <View style={[styles.locIcon, { width: s(52), height: s(52), borderRadius: s(26) }]}>
                <PinIcon size={s(28)} color={BLUE} />
              </View>
              <View style={[styles.flex, { marginLeft: s(12) }]}>
                <Text allowFontScaling={false} style={[styles.locCaption, { fontSize: fs(18) }]}>
                  {t('Live from')}
                </Text>
                <Text allowFontScaling={false} numberOfLines={2} style={[styles.locPlace, { fontSize: fs(24), lineHeight: fs(29) }]}>
                  {current.place}
                </Text>
                {coords ? (
                  <View style={[styles.row, { marginTop: s(4) }]}>
                    <TargetIcon size={s(24)} color={BODY} />
                    <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.locCoords, { fontSize: fs(19), marginLeft: s(6) }]}>
                      {coordsLabel(coords.lat, coords.lng)}
                    </Text>
                  </View>
                ) : null}
              </View>
              <TouchableOpacity
                onPress={openMap}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={t('View Map')}
                style={[styles.mapButton, { borderRadius: s(12), paddingVertical: s(6), paddingHorizontal: s(12), marginLeft: s(8) }]}
              >
                <MapFoldIcon size={s(28)} />
                <Text allowFontScaling={false} style={[styles.mapButtonText, { fontSize: fs(18), marginTop: s(1) }]}>
                  {t('View Map')}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Stats */}
            <View style={[styles.statsGrid, { marginTop: s(12), columnGap: s(8) }]}>
              {stats.map(item => (
                <View key={item.key} style={[styles.stat, { borderRadius: s(16), paddingVertical: s(12), paddingHorizontal: s(4) }]}>
                  {item.icon}
                  <Text allowFontScaling={false} style={[styles.statValue, { fontSize: fs(32), lineHeight: fs(38), marginTop: s(4) }]}>
                    {item.value}
                  </Text>
                  <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.small, { fontSize: fs(19) }]}>
                    {t(item.label)}
                  </Text>
                </View>
              ))}
            </View>

            {/* Tabs */}
            <View style={[styles.tabs, { marginTop: s(12), marginHorizontal: s(-8), borderRadius: s(20), padding: s(4) }]}>
              {([
                { key: 'comments', label: `${t('Live Comments')} (${comments.length})`, icon: MessageIcon },
                { key: 'viewers', label: `${t('Viewers')} (${liveViewers})`, icon: FamilyIcon },
                { key: 'details', label: t('Event Details'), icon: InfoIcon },
              ] as Array<{ key: Tab; label: string; icon: React.ComponentType<{ size: number; color: string }> }>).map(item => {
                const selected = tab === item.key;
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.key}
                    activeOpacity={0.85}
                    onPress={() => setTab(item.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[styles.tab, { height: s(66), borderRadius: s(16), backgroundColor: selected ? NAVY : 'transparent' }]}
                  >
                    {!compact ? <Icon size={s(28)} color={selected ? '#FFFFFF' : NAVY} /> : null}
                    <Text
                      allowFontScaling={false}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                      style={[styles.tabText, { fontSize: fs(19), color: selected ? '#FFFFFF' : NAVY, marginLeft: compact ? 0 : s(6) }]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Tab content */}
            <View style={[styles.panel, { marginTop: s(8), borderRadius: s(16), padding: s(8) }]}>
              {tab === 'comments' ? (
                <>
                  <ScrollView ref={commentScroll} nestedScrollEnabled scrollEnabled={commentsOpen} style={commentsOpen ? { maxHeight: s(380) } : undefined} showsVerticalScrollIndicator={false}>
                    {comments.length === 0 ? (
                      <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(21), paddingVertical: s(24) }]}>
                        {live ? t('No comments yet.') : t('Comments will appear here once you go live.')}
                      </Text>
                    ) : (
                      (commentsOpen ? comments : comments.slice(-COLLAPSED_COMMENTS)).map((comment, index) => (
                        <View key={comment.id} style={[styles.commentRow, index > 0 && styles.divider, { paddingVertical: s(9) }]}>
                          {renderAvatar(comment.name, s(66))}
                          <View style={[styles.flex, { marginLeft: s(10) }]}>
                            <View style={styles.row}>
                              <Text allowFontScaling={false} numberOfLines={1} style={[styles.commentName, { fontSize: fs(21), flexShrink: 1 }]}>
                                {comment.name}
                                {comment.role ? ` (${t(comment.role)})` : ''}
                              </Text>
                              <Text allowFontScaling={false} style={[styles.small, { fontSize: fs(17), marginLeft: s(8) }]}>
                                {timeOf(comment.at)}
                              </Text>
                            </View>
                            <Text allowFontScaling={false} style={[styles.commentText, { fontSize: fs(20), marginTop: s(2) }]}>
                              {comment.text}
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => setLiked(value => ({ ...value, [comment.id]: !value[comment.id] }))}
                            hitSlop={10}
                            accessibilityRole="button"
                            accessibilityLabel={t('Like')}
                            style={{ marginLeft: s(8) }}
                          >
                            <HeartIcon size={s(30)} color={liked[comment.id] ? RED : BODY} filled={!!liked[comment.id]} />
                          </TouchableOpacity>
                        </View>
                      ))
                    )}
                  </ScrollView>
                  {comments.length > COLLAPSED_COMMENTS ? (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => setCommentsOpen(value => !value)}
                      accessibilityRole="button"
                      accessibilityState={{ expanded: commentsOpen }}
                      style={[styles.expandRow, { paddingVertical: s(10) }]}
                    >
                      <Text allowFontScaling={false} style={[styles.mapLink, { fontSize: fs(19), marginRight: s(6) }]}>
                        {commentsOpen ? t('Show Less') : `${t('View All')} (${comments.length})`}
                      </Text>
                      <View style={{ transform: [{ rotate: commentsOpen ? '-90deg' : '90deg' }] }}>
                        <ChevronRightIcon size={s(22)} color={BLUE} />
                      </View>
                    </TouchableOpacity>
                  ) : null}
                  <View style={[styles.inputRow, { marginTop: s(8), columnGap: s(8) }]}>
                    <View style={[styles.input, { minHeight: s(66), borderRadius: s(33), paddingHorizontal: s(14) }]}>
                      <Text allowFontScaling={false} style={{ fontSize: fs(28) }}>
                        😊
                      </Text>
                      <TextInput
                        allowFontScaling={false}
                        value={draft}
                        onChangeText={setDraft}
                        placeholder={t('Write a comment...')}
                        placeholderTextColor="#8A97AD"
                        onSubmitEditing={postComment}
                        returnKeyType="send"
                        style={[styles.inputText, { fontSize: fs(21), marginLeft: s(10) }]}
                      />
                    </View>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={postComment}
                      accessibilityRole="button"
                      accessibilityLabel={t('Send')}
                      style={[styles.sendButton, { width: s(66), height: s(66), borderRadius: s(33) }]}
                    >
                      <SendIcon size={s(32)} />
                    </TouchableOpacity>
                  </View>
                </>
              ) : null}

              {tab === 'viewers' ? (
                <ScrollView nestedScrollEnabled style={{ maxHeight: s(430) }} showsVerticalScrollIndicator={false}>
                  {viewers.length === 0 ? (
                    <Text allowFontScaling={false} style={[styles.empty, { fontSize: fs(21), paddingVertical: s(24) }]}>
                      {t('No viewers yet.')}
                    </Text>
                  ) : (
                    [...viewers].reverse().map((viewer, index) => (
                      <View key={viewer.id} style={[styles.commentRow, index > 0 && styles.divider, { paddingVertical: s(9) }]}>
                        {renderAvatar(viewer.name, s(60))}
                        <View style={[styles.flex, { marginLeft: s(10) }]}>
                          <Text allowFontScaling={false} numberOfLines={1} style={[styles.commentName, { fontSize: fs(21) }]}>
                            {viewer.name}
                            {viewer.role ? ` (${t(viewer.role)})` : ''}
                          </Text>
                          <Text allowFontScaling={false} style={[styles.small, { fontSize: fs(17) }]}>
                            {t('Joined')} {timeOf(viewer.joinedAt)}
                          </Text>
                        </View>
                      </View>
                    ))
                  )}
                </ScrollView>
              ) : null}

              {tab === 'details' ? (
                <View style={{ padding: s(6) }}>
                  {[
                    { label: 'Event', value: t(title) },
                    { label: 'Case ID / Body No.', value: current.caseNo },
                    { label: 'Family', value: t(current.family) },
                    { label: 'Location', value: current.place },
                    { label: 'Started', value: live ? dateTimeOf(startedAt.current) : t('Not started') },
                    { label: 'Duration', value: formatClock(elapsed) },
                    { label: 'Conducted By', value: 'Moksha Sewa Team' },
                  ].map((row, index) => (
                    <View key={row.label} style={[styles.detailRow, index > 0 && styles.divider, { paddingVertical: s(10) }]}>
                      <Text allowFontScaling={false} style={[styles.small, { fontSize: fs(19), width: '38%' }]}>
                        {t(row.label)}
                      </Text>
                      <Text allowFontScaling={false} style={[styles.commentName, { fontSize: fs(20), flex: 1 }]}>
                        {row.value}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {!keyboardOpen ? <BottomTabBar active="home" /> : null}
      {/* Share the live stream with the family */}
      <Modal visible={shareOpen} transparent animationType="slide" onRequestClose={() => setShareOpen(false)}>
        <View style={styles.shareRoot}>
          <TouchableOpacity activeOpacity={1} style={styles.shareBackdrop} onPress={() => setShareOpen(false)} accessibilityLabel={t('Close')} />
          <View style={[styles.shareSheet, { borderTopLeftRadius: s(24), borderTopRightRadius: s(24), paddingBottom: Math.max(insets.bottom, s(16)) }]}>
            <View style={[styles.shareGrabber, { width: s(70), height: s(6), borderRadius: s(3), marginTop: s(10) }]} />
            <View style={{ paddingHorizontal: s(20), paddingVertical: s(14) }}>
              <Text allowFontScaling={false} style={[styles.title, { fontSize: fs(30) }]}>
                {t('Share with Family')}
              </Text>
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.small, { fontSize: fs(20), marginTop: s(2) }]}>
                {current.caseNo}  •  {current.family}
              </Text>
            </View>
            <ScrollView style={{ maxHeight: s(620) }} showsVerticalScrollIndicator={false}>
              {current.contacts.map((contact, index) => (
                <View key={contact.id} style={[styles.shareRow, index > 0 && styles.divider, { paddingVertical: s(12), paddingHorizontal: s(20) }]}>
                  <View style={[styles.shareAvatar, { width: s(68), height: s(68), borderRadius: s(34), backgroundColor: contact.tint }]}>
                    <PersonIcon size={s(38)} color={contact.tintColor} />
                  </View>
                  <View style={[styles.flex, { marginLeft: s(14) }]}>
                    <Text allowFontScaling={false} numberOfLines={1} style={[styles.commentName, { fontSize: fs(24) }]}>
                      {contact.name}
                    </Text>
                    <Text allowFontScaling={false} numberOfLines={1} style={[styles.small, { fontSize: fs(19) }]}>
                      {t(contact.relationship)}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => shareToContact(contact.id, contact.phone, 'chat')}
                    accessibilityRole="button"
                    accessibilityLabel={`${t('Message')} ${contact.name}`}
                    style={[styles.shareIcon, { width: s(60), height: s(60), borderRadius: s(30), backgroundColor: '#EAF0FB' }]}
                  >
                    <MessageIcon size={s(30)} color={BLUE} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => shareToContact(contact.id, contact.phone, 'whatsapp')}
                    accessibilityRole="button"
                    accessibilityLabel={`WhatsApp ${contact.name}`}
                    style={[styles.shareIcon, { width: s(60), height: s(60), borderRadius: s(30), backgroundColor: '#E4F5EA', marginLeft: s(8) }]}
                  >
                    <WhatsAppIcon size={s(32)} />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={shareMore}
              accessibilityRole="button"
              style={[styles.shareMore, { height: s(64), borderRadius: s(32), marginHorizontal: s(20), marginTop: s(12) }]}
            >
              <ArrowShareIcon size={s(30)} color={BLUE} />
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.shareMoreText, { fontSize: fs(23), marginLeft: s(10) }]}>
                {t('More apps')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  root: { flex: 1, backgroundColor: '#F4F7FC' },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F4F7FC' },
  title: { fontFamily: typography.fonts.bold, color: NAVY },
  video: { overflow: 'hidden', backgroundColor: '#0B1220' },
  videoFull: { flex: 1 },
  noCamera: { color: '#FFFFFF', textAlign: 'center', marginTop: 70, paddingHorizontal: 24, fontFamily: typography.fonts.medium },
  pausedOverlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.55)' },
  pausedText: { color: '#FFFFFF', fontFamily: typography.fonts.bold },
  topRow: { position: 'absolute', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  liveBadge: { flexDirection: 'row', alignItems: 'center' },
  liveDot: { backgroundColor: '#FFFFFF' },
  liveText: { color: '#FFFFFF', fontFamily: typography.fonts.bold },
  pill: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.55)' },
  pillText: { color: '#FFFFFF', fontFamily: typography.fonts.semibold },
  shareRoot: { flex: 1, justifyContent: 'flex-end' },
  shareBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(8,40,85,0.45)' },
  shareSheet: { backgroundColor: '#FFFFFF' },
  shareGrabber: { alignSelf: 'center', backgroundColor: '#D3DCEC' },
  shareRow: { flexDirection: 'row', alignItems: 'center' },
  shareAvatar: { alignItems: 'center', justifyContent: 'center' },
  shareIcon: { alignItems: 'center', justifyContent: 'center' },
  shareMore: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#C9D6EE', backgroundColor: '#F4F7FD' },
  shareMoreText: { fontFamily: typography.fonts.semibold, color: NAVY },
  eventTag: { position: 'absolute', backgroundColor: 'rgba(8,40,85,0.78)', maxWidth: '70%' },
  eventTagText: { fontFamily: typography.fonts.semibold, color: '#FFFFFF' },
  sideActions: { position: 'absolute', alignItems: 'center' },
  sideButton: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  bottomRow: { position: 'absolute', flexDirection: 'row', alignItems: 'center' },
  track: { flex: 1, backgroundColor: 'rgba(255,255,255,0.4)', justifyContent: 'center' },
  trackFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: RED },
  trackLive: { position: 'absolute', backgroundColor: RED },
  trackLiveText: { color: '#FFFFFF', fontFamily: typography.fonts.bold },
  eventChip: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  eventChipText: { fontFamily: typography.fonts.semibold, textAlign: 'center' },
  eventRow: { flexDirection: 'row' },
  locationCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D6E1F5', shadowColor: '#0B2A5B', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  locIcon: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#E4EEFC' },
  locCaption: { fontFamily: typography.fonts.medium, color: BODY },
  locPlace: { fontFamily: typography.fonts.bold, color: NAVY },
  locCoords: { fontFamily: typography.fonts.medium, color: BODY },
  mapButton: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#EEF4FD', borderWidth: 1, borderColor: '#D6E1F5' },
  mapLink: { fontFamily: typography.fonts.semibold, color: BLUE },
  mapButtonText: { fontFamily: typography.fonts.semibold, color: BLUE },
  small: { fontFamily: typography.fonts.regular, color: BODY },
  statsGrid: { flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E8F4' },
  statValue: { fontFamily: typography.fonts.bold, color: NAVY },
  statSub: { fontFamily: typography.fonts.medium, color: GREEN },
  tabs: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E8F4' },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  tabText: { fontFamily: typography.fonts.semibold },
  panel: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E8F4' },
  empty: { fontFamily: typography.fonts.medium, color: BODY, textAlign: 'center' },
  commentRow: { flexDirection: 'row', alignItems: 'center' },
  divider: { borderTopWidth: 1, borderTopColor: '#EDF1F8' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: typography.fonts.bold },
  commentName: { fontFamily: typography.fonts.bold, color: NAVY },
  commentText: { fontFamily: typography.fonts.regular, color: BODY },
  expandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#F7F9FE', borderWidth: 1, borderColor: '#D6E1F5' },
  inputText: { flex: 1, padding: 0, fontFamily: typography.fonts.regular, color: NAVY },
  sendButton: { alignItems: 'center', justifyContent: 'center', backgroundColor: NAVY },
  detailRow: { flexDirection: 'row', alignItems: 'center' },
  controls: { flexDirection: 'row', flexWrap: 'wrap' },
  control: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E8F4' },
  controlActive: { backgroundColor: '#E4EEFC', borderColor: BLUE },
  controlText: { fontFamily: typography.fonts.medium, color: NAVY, textAlign: 'center' },
  connection: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF6EE', borderWidth: 1, borderColor: '#CFE8D7' },
  connectionText: { fontFamily: typography.fonts.semibold },
  buttons: { flexDirection: 'row' },
  outlineButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: NAVY, backgroundColor: '#FFFFFF' },
  outlineText: { fontFamily: typography.fonts.bold, color: NAVY },
  solidButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: NAVY },
  solidText: { fontFamily: typography.fonts.bold, color: '#FFFFFF', flexShrink: 1 },
  stopSquare: { borderWidth: 2.5, borderColor: NAVY },
});
