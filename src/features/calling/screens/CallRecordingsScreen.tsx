import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  GestureResponderEvent,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Video, { type VideoRef } from 'react-native-video';
import { MainScreenFrame } from '../../../components/layout/MainScreenFrame';
import { NavigationProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { typography } from '../../../theme/typography';
import { useT } from '../../../i18n';
import {
  ArrowInIcon,
  ArrowOutIcon,
  MicIcon,
  PauseIcon,
  PlayIcon,
} from '../../family/FamilyIcons';
import { RoleChip, SmallAvatar } from '../components/PersonBadge';
import {
  CallRecord,
  clockOf,
  dayLabelOf,
  timeOf,
  toCallRecord,
} from '../callData';
import { callApi } from '../services/callApi';

/**
 * Call Recordings: every recorded call this person was on (both people of a call see it), newest
 * first, with a player. A recording is mixed on the server after the call ("Processing…" until then)
 * and deleted after the keep time. The play link is asked for when Play is tapped, and only the two
 * people on the call can get one.
 */

const NAVY = '#082855';
const BODY = '#3C4F6B';
const BLUE = '#1E56A0';
const GREEN = '#1B7F3B';
const MAX_CONTENT_WIDTH = 720;

interface Player {
  callId: string;
  url: string;
  playing: boolean;
  position: number;
  duration: number;
  loading: boolean;
  /** A new player is made for each play after the end (the old one stays "ended") */
  round: number;
}

export const CallRecordingsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'CallRecordings'>>();
  const { s, fst: fs } = useDesignScale();
  const { t } = useT();
  const [items, setItems] = useState<CallRecord[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [player, setPlayer] = useState<Player | null>(null);
  const [playError, setPlayError] = useState<string | null>(null);
  const video = useRef<VideoRef>(null);
  const barWidth = useRef(1);

  const load = useCallback(
    async (more = false) => {
      setLoading(true);
      setError(false);
      try {
        const before = more ? items[items.length - 1]?.at : undefined;
        const page = await callApi.recordings(before);
        const records = page.items.map(toCallRecord);
        setItems(current =>
          more
            ? [
                ...current,
                ...records.filter(r => !current.some(c => c.id === r.id)),
              ]
            : records,
        );
        setHasMore(page.hasMore);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    },
    [items],
  );

  // Every visit: a call just made may have its recording ready now
  const loadRef = useRef(load);
  loadRef.current = load;
  useEffect(
    () => navigation.addListener('focus', () => loadRef.current(false)),
    [navigation],
  );
  // Leaving the screen stops the sound
  useEffect(
    () =>
      navigation.addListener('blur', () =>
        setPlayer(p => (p ? { ...p, playing: false } : p)),
      ),
    [navigation],
  );

  const onPull = () => {
    setPulling(true);
    load(false).finally(() => setPulling(false));
  };

  const play = async (call: CallRecord) => {
    setPlayError(null);
    if (player?.callId === call.id) {
      setPlayer({ ...player, playing: !player.playing });
      return;
    }
    setPlayer({
      callId: call.id,
      url: '',
      playing: false,
      position: 0,
      duration: call.recording?.durationSec ?? 0,
      loading: true,
      round: 0,
    });
    try {
      const link = await callApi.recordingLink(call.id);
      setPlayer(p =>
        p?.callId === call.id
          ? {
              ...p,
              url: link.url,
              playing: true,
              loading: false,
              duration: link.durationSec || p.duration,
            }
          : p,
      );
    } catch {
      setPlayer(null);
      setPlayError(t('This recording could not be played. Please try again.'));
    }
  };

  const seek = (e: GestureResponderEvent) => {
    if (!player?.duration) {
      return;
    }
    const to =
      Math.max(0, Math.min(1, e.nativeEvent.locationX / barWidth.current)) *
      player.duration;
    video.current?.seek(to);
    setPlayer({ ...player, position: to });
  };

  const renderItem = (call: CallRecord, index: number) => {
    const ready = call.recording?.status === 'ready';
    const mine = player?.callId === call.id ? player : null;
    const newDay =
      index === 0 || dayLabelOf(items[index - 1].at) !== dayLabelOf(call.at);
    const length = call.recording?.durationSec ?? call.durationSec;
    return (
      <View key={call.id}>
        {newDay && (
          <Text
            allowFontScaling={false}
            style={[styles.dayText, { fontSize: fs(22), marginTop: s(18) }]}
          >
            {t(dayLabelOf(call.at))}
          </Text>
        )}
        <View
          style={[
            styles.card,
            { padding: s(16), borderRadius: s(20), marginTop: s(12) },
          ]}
        >
          <View style={styles.row}>
            <SmallAvatar person={call.person} size={s(84)} />
            <View style={[styles.flex, { marginLeft: s(16) }]}>
              <View style={styles.row}>
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={[
                    styles.name,
                    { fontSize: fs(27), marginRight: s(10) },
                  ]}
                >
                  {call.person.name}
                </Text>
                <RoleChip
                  role={call.person.role}
                  label={t(
                    call.person.role === 'volunteer' ? 'Volunteer' : 'Staff',
                  )}
                  fontSize={fs(16)}
                  radius={s(6)}
                />
              </View>
              <View style={[styles.row, { marginTop: s(4) }]}>
                {call.direction === 'incoming' ? (
                  <ArrowInIcon size={s(24)} color={BLUE} />
                ) : (
                  <ArrowOutIcon size={s(24)} color={GREEN} />
                )}
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={[styles.meta, { fontSize: fs(21), marginLeft: s(8) }]}
                >
                  {t(call.direction === 'incoming' ? 'Incoming' : 'Outgoing')} •{' '}
                  {timeOf(call.at)}
                  {length ? `  •  ${clockOf(length)}` : ''}
                </Text>
              </View>
              {!ready && (
                <View
                  style={[
                    styles.processing,
                    {
                      borderRadius: s(8),
                      paddingHorizontal: s(10),
                      paddingVertical: s(2),
                      marginTop: s(6),
                    },
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={[styles.processingText, { fontSize: fs(18) }]}
                  >
                    {t('Processing…')}
                  </Text>
                </View>
              )}
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={!ready || mine?.loading}
              onPress={() => play(call)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel={`${mine?.playing ? t('Pause') : t('Play')} ${
                call.person.name
              }`}
              style={[
                styles.playButton,
                {
                  width: s(76),
                  height: s(76),
                  borderRadius: s(38),
                  marginLeft: s(10),
                  opacity: ready ? 1 : 0.4,
                },
              ]}
            >
              {mine?.loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : mine?.playing ? (
                <PauseIcon size={s(30)} />
              ) : (
                <PlayIcon size={s(30)} />
              )}
            </TouchableOpacity>
          </View>

          {/* The player of the recording that is playing / paused */}
          {mine && !mine.loading && (
            <View style={{ marginTop: s(16) }}>
              <TouchableOpacity
                activeOpacity={1}
                onPress={seek}
                onLayout={e => {
                  barWidth.current = Math.max(1, e.nativeEvent.layout.width);
                }}
                style={{ paddingVertical: s(10) }}
                accessibilityRole="adjustable"
                accessibilityLabel={t('Recording position')}
              >
                <View
                  style={[styles.track, { height: s(8), borderRadius: s(4) }]}
                >
                  <View
                    style={[
                      styles.progress,
                      {
                        width: `${
                          mine.duration
                            ? Math.min(
                                100,
                                (mine.position / mine.duration) * 100,
                              )
                            : 0
                        }%`,
                        borderRadius: s(4),
                      },
                    ]}
                  />
                </View>
              </TouchableOpacity>
              <View style={[styles.row, styles.between]}>
                <Text
                  allowFontScaling={false}
                  style={[styles.time, { fontSize: fs(19) }]}
                >
                  {clockOf(Math.floor(mine.position))}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.time, { fontSize: fs(19) }]}
                >
                  {clockOf(Math.round(mine.duration))}
                </Text>
              </View>
            </View>
          )}
        </View>
      </View>
    );
  };

  const source = useMemo(
    () => (player?.url ? { uri: player.url } : null),
    [player?.url],
  );

  return (
    <>
      <MainScreenFrame
        hideGreeting
        onBack={() => navigation.goBack()}
        title={t('Call Recordings')}
        subtitle={t('Recorded team calls')}
        active="home"
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={onPull}
            colors={[BLUE]}
          />
        }
      >
        <View style={styles.content}>
          <View
            style={[
              styles.note,
              styles.row,
              { padding: s(14), borderRadius: s(16) },
            ]}
          >
            <MicIcon size={s(30)} color={BLUE} />
            <Text
              allowFontScaling={false}
              style={[styles.noteText, { fontSize: fs(20), marginLeft: s(12) }]}
            >
              {t(
                'Answered calls are recorded. Only the two people on a call can play its recording. Recordings are deleted after 90 days.',
              )}
            </Text>
          </View>

          {playError ? (
            <Text
              allowFontScaling={false}
              style={[styles.error, { fontSize: fs(21), marginTop: s(12) }]}
            >
              {playError}
            </Text>
          ) : null}

          {items.length === 0 ? (
            <View
              style={[
                styles.emptyBox,
                { marginTop: s(40), padding: s(30), borderRadius: s(20) },
              ]}
            >
              {loading ? (
                <ActivityIndicator color={BLUE} />
              ) : (
                <>
                  <MicIcon size={s(60)} color="#9AAAC4" />
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.empty,
                      { fontSize: fs(24), marginTop: s(12) },
                    ]}
                  >
                    {error
                      ? t(
                          'Recordings could not be loaded. Pull down to try again.',
                        )
                      : t('No call recordings yet.')}
                  </Text>
                </>
              )}
            </View>
          ) : (
            items.map(renderItem)
          )}

          {hasMore && items.length > 0 && (
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={loading}
              onPress={() => load(true)}
              accessibilityRole="button"
              style={[
                styles.more,
                {
                  marginTop: s(22),
                  borderRadius: s(16),
                  paddingVertical: s(16),
                },
              ]}
            >
              {loading ? (
                <ActivityIndicator color={BLUE} />
              ) : (
                <Text
                  allowFontScaling={false}
                  style={[styles.moreText, { fontSize: fs(21) }]}
                >
                  {t('Load older recordings')}
                </Text>
              )}
            </TouchableOpacity>
          )}
          <View style={{ height: s(40) }} />
        </View>
      </MainScreenFrame>

      {/* The sound itself (no picture), outside the scrolling list */}
      {player && source ? (
        <Video
          key={`${player.callId}-${player.round}`}
          ref={video}
          source={source}
          paused={!player.playing}
          playInBackground={false}
          progressUpdateInterval={250}
          style={styles.hidden}
          onLoad={e =>
            setPlayer(p =>
              p ? { ...p, duration: e.duration || p.duration } : p,
            )
          }
          onProgress={e =>
            setPlayer(p => (p ? { ...p, position: e.currentTime } : p))
          }
          onAudioFocusChanged={e => {
            // Another app took the sound (a call, music): show it paused
            if (!e.hasAudioFocus) {
              setPlayer(p => (p ? { ...p, playing: false } : p));
            }
          }}
          onEnd={() =>
            // Played to the end: back to the start; Play again makes a fresh player
            setPlayer(p =>
              p ? { ...p, playing: false, position: 0, round: p.round + 1 } : p,
            )
          }
          onError={() => {
            setPlayer(null);
            setPlayError(
              t('This recording could not be played. Please try again.'),
            );
          }}
        />
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { justifyContent: 'space-between' },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE5F2',
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  dayText: {
    fontFamily: typography.fonts.semibold,
    color: BLUE,
    marginBottom: 2,
  },
  name: { fontFamily: typography.fonts.semibold, color: NAVY, flexShrink: 1 },
  meta: {
    fontFamily: typography.fonts.regular,
    color: '#5B6B84',
    flexShrink: 1,
  },
  processing: { alignSelf: 'flex-start', backgroundColor: '#FFF1DC' },
  processingText: { fontFamily: typography.fonts.semibold, color: '#B45309' },
  playButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BLUE,
  },
  track: { backgroundColor: '#DCE6F5', overflow: 'hidden' },
  progress: { height: '100%', backgroundColor: BLUE },
  time: { fontFamily: typography.fonts.medium, color: BODY },
  note: {
    backgroundColor: '#EEF4FD',
    borderWidth: 1,
    borderColor: '#D6E1F5',
    marginTop: 6,
  },
  noteText: { fontFamily: typography.fonts.regular, color: BODY, flex: 1 },
  error: {
    fontFamily: typography.fonts.medium,
    color: '#D32F2F',
    textAlign: 'center',
  },
  emptyBox: { alignItems: 'center', backgroundColor: '#F4F7FC' },
  empty: {
    fontFamily: typography.fonts.medium,
    color: BODY,
    textAlign: 'center',
  },
  more: {
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#B9CDF0',
    backgroundColor: '#F6F9FF',
  },
  moreText: { fontFamily: typography.fonts.semibold, color: BLUE },
  hidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    left: 0,
    bottom: 0,
  },
});
