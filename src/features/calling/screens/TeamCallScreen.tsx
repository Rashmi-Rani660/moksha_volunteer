import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, LinearGradient, Rect, Stop } from 'react-native-svg';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { typography } from '../../../theme/typography';
import { useT } from '../../../i18n';
import { MicIcon, VolumeIcon } from '../../family/FamilyIcons';
import { CallAvatar } from '../components/CallAvatar';
import { CallControl } from '../components/CallControl';
import { EndCallIcon, HandsetIcon } from '../CallIcons';
import { clockOf, logCall } from '../callData';

/**
 * Team audio call: UI ONLY. One screen for every stage of a call, driven by local state:
 *   outgoing:  Calling… → Ringing… → (demo: answered after a few seconds) → active
 *   incoming:  Accept → active, Reject → back
 *   active:    timer, Mute, Speaker, End
 *   ended:     "Call ended" for a moment, then back to where the call started
 * Nothing is sent or heard: no audio, network or calling SDK yet.
 */

type Phase = 'calling' | 'ringing' | 'incoming' | 'active' | 'ended';

/** Demo timings (ms) for an outgoing call */
const CALLING_TO_RINGING = 1500;
const RINGING_TO_ANSWERED = 4500;
const ENDED_SCREEN = 1300;

const GOLD = '#F5D36B';

export const TeamCallScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'TeamCall'>>();
  const { params } = useRoute<ScreenRouteProp<'TeamCall'>>();
  const { person, direction } = params;
  const { s, fst: fs, width, height } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();

  const [phase, setPhase] = useState<Phase>(direction === 'incoming' ? 'incoming' : 'calling');
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const startedAt = useRef(Date.now());
  const connectedAt = useRef<number | null>(null);
  const finished = useRef(false);

  // Outgoing demo: Calling… → Ringing… → answered
  useEffect(() => {
    if (phase === 'calling') {
      const timer = setTimeout(() => setPhase('ringing'), CALLING_TO_RINGING);
      return () => clearTimeout(timer);
    }
    if (phase === 'ringing') {
      const timer = setTimeout(() => setPhase('active'), RINGING_TO_ANSWERED);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [phase]);

  // Call timer while connected
  useEffect(() => {
    if (phase !== 'active') {
      return undefined;
    }
    if (connectedAt.current === null) {
      connectedAt.current = Date.now();
    }
    const tick = () => setSeconds(Math.floor((Date.now() - (connectedAt.current ?? Date.now())) / 1000));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  /** Ends the call (any stage), writes it to the call history, shows "Call ended", then goes back */
  const finish = useCallback(
    (how: 'end' | 'reject') => {
      if (finished.current) {
        return;
      }
      finished.current = true;
      const talked = connectedAt.current !== null ? Math.max(1, Math.floor((Date.now() - connectedAt.current) / 1000)) : 0;
      logCall({
        person,
        direction,
        at: startedAt.current,
        durationSec: talked,
        status: talked > 0 ? 'completed' : how === 'reject' ? 'declined' : 'cancelled',
      });
      setSeconds(talked);
      setPhase('ended');
      setTimeout(() => {
        if (navigation.canGoBack()) {
          navigation.goBack();
        }
      }, ENDED_SCREEN);
    },
    [direction, navigation, person],
  );

  // Android back button: ends (or rejects) the call instead of leaving it running
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (phase === 'ended') {
        return true;
      }
      finish(phase === 'incoming' ? 'reject' : 'end');
      return true;
    });
    return () => sub.remove();
  }, [finish, phase]);

  const role = t(person.role === 'volunteer' ? 'Volunteer' : 'Staff');
  const detail = [person.designation, person.department].filter(Boolean).filter(text => text !== role && text !== 'Volunteer').join('  •  ');

  const status =
    phase === 'calling'
      ? t('Calling…')
      : phase === 'ringing'
      ? t('Ringing…')
      : phase === 'incoming'
      ? t('Incoming Audio Call')
      : phase === 'active'
      ? clockOf(seconds)
      : seconds > 0
      ? `${t('Call ended')}  •  ${clockOf(seconds)}`
      : direction === 'incoming'
      ? t('Call declined')
      : t('Call ended');

  const avatarSize = Math.min(s(300), width * 0.42, height * 0.24);
  const button = Math.min(s(150), 78);
  const icon = button * 0.42;
  const label = Math.max(fs(22), 12);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Calling background: the app's navy, a soft gold glow behind the photo */}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id="callBg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0A4A93" />
            <Stop offset="0.55" stopColor="#0E2B66" />
            <Stop offset="1" stopColor="#01204A" />
          </LinearGradient>
          <RadialGradient id="callGlow" cx="50%" cy="34%" r="45%">
            <Stop offset="0" stopColor={GOLD} stopOpacity="0.22" />
            <Stop offset="1" stopColor={GOLD} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#callBg)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#callGlow)" />
      </Svg>

      <View style={[styles.content, { paddingTop: insets.top + s(30), paddingBottom: insets.bottom + s(50) }]}>
        {/* Top: what kind of call */}
        <View style={[styles.pill, { paddingHorizontal: s(22), paddingVertical: s(8), borderRadius: s(30) }]}>
          <Text allowFontScaling={false} style={[styles.pillText, { fontSize: Math.max(fs(20), 11) }]}>
            {t('Moksha Sewa')}  •  {t('Audio Call')}
          </Text>
        </View>

        {/* Middle: who, and the state of the call */}
        <View style={styles.middle}>
          <CallAvatar person={person} size={avatarSize} pulsing={phase === 'calling' || phase === 'ringing' || phase === 'incoming'} />
          <Text allowFontScaling={false} numberOfLines={2} style={[styles.name, { fontSize: Math.max(fs(50), 24), marginTop: s(10), paddingHorizontal: s(40) }]}>
            {person.name}
          </Text>
          <View style={[styles.roleRow, { marginTop: s(10) }]}>
            <View style={[styles.roleBadge, person.role === 'volunteer' ? styles.roleVolunteer : styles.roleStaff, { borderRadius: s(8), paddingHorizontal: s(14), paddingVertical: s(4) }]}>
              <Text allowFontScaling={false} style={[styles.roleText, { fontSize: Math.max(fs(19), 11) }]}>
                {role.toUpperCase()}
              </Text>
            </View>
            {detail ? (
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.detail, { fontSize: Math.max(fs(22), 12), marginLeft: s(12) }]}>
                {detail}
              </Text>
            ) : null}
          </View>

          {phase === 'active' && (
            <View style={[styles.connected, { marginTop: s(26), borderRadius: s(20), paddingHorizontal: s(16), paddingVertical: s(5) }]}>
              <View style={[styles.dot, { width: s(14), height: s(14), borderRadius: s(7) }]} />
              <Text allowFontScaling={false} style={[styles.connectedText, { fontSize: Math.max(fs(20), 11), marginLeft: s(8) }]}>
                {t('Connected')}
              </Text>
            </View>
          )}
          <Text
            allowFontScaling={false}
            style={[phase === 'active' ? styles.timer : styles.status, { fontSize: phase === 'active' ? Math.max(fs(40), 20) : Math.max(fs(28), 15), marginTop: s(phase === 'active' ? 10 : 26) }]}
          >
            {status}
          </Text>
          {phase === 'active' && (muted || speaker) && (
            <Text allowFontScaling={false} style={[styles.hint, { fontSize: Math.max(fs(20), 11), marginTop: s(8) }]}>
              {[muted ? t('Microphone off') : '', speaker ? t('Speaker on') : ''].filter(Boolean).join('  •  ')}
            </Text>
          )}
        </View>

        {/* Bottom: the buttons of this stage */}
        <View style={styles.bottom}>
          {phase === 'incoming' && (
            <View style={[styles.row, { columnGap: s(150) }]}>
              <CallControl tone="red" label={t('Reject')} size={button} fontSize={label} icon={<EndCallIcon size={icon} />} onPress={() => finish('reject')} />
              <CallControl tone="green" label={t('Accept')} size={button} fontSize={label} icon={<HandsetIcon size={icon} />} onPress={() => setPhase('active')} />
            </View>
          )}

          {phase === 'active' && (
            <View style={[styles.row, { columnGap: s(110), marginBottom: s(50) }]}>
              <CallControl
                tone="toggle"
                active={muted}
                label={muted ? t('Unmute') : t('Mute')}
                size={button}
                fontSize={label}
                icon={<MicIcon size={icon} color={muted ? '#0E2B66' : '#FFFFFF'} muted={muted} />}
                onPress={() => setMuted(value => !value)}
              />
              <CallControl
                tone="toggle"
                active={speaker}
                label={speaker ? t('Speaker on') : t('Speaker')}
                size={button}
                fontSize={label}
                icon={<VolumeIcon size={icon} color={speaker ? '#0E2B66' : '#FFFFFF'} />}
                onPress={() => setSpeaker(value => !value)}
              />
            </View>
          )}

          {(phase === 'calling' || phase === 'ringing' || phase === 'active') && (
            <CallControl tone="red" label={t('End Call')} size={button} fontSize={label} icon={<EndCallIcon size={icon} />} onPress={() => finish('end')} />
          )}

          {phase === 'ended' && <View style={{ height: button + label * 2 }} />}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E2B66' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'space-between' },
  pill: { backgroundColor: 'rgba(255, 255, 255, 0.12)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.18)' },
  pillText: { fontFamily: typography.fonts.semibold, color: 'rgba(255, 255, 255, 0.9)', letterSpacing: 0.3 },
  middle: { alignItems: 'center', width: '100%' },
  name: { fontFamily: typography.fonts.bold, color: '#FFFFFF', textAlign: 'center' },
  roleRow: { flexDirection: 'row', alignItems: 'center', maxWidth: '90%' },
  roleBadge: { borderWidth: 1 },
  roleStaff: { backgroundColor: 'rgba(220, 235, 250, 0.18)', borderColor: 'rgba(220, 235, 250, 0.5)' },
  roleVolunteer: { backgroundColor: 'rgba(34, 164, 93, 0.25)', borderColor: 'rgba(120, 220, 160, 0.6)' },
  roleText: { fontFamily: typography.fonts.bold, color: '#FFFFFF', letterSpacing: 0.8 },
  detail: { fontFamily: typography.fonts.regular, color: 'rgba(255, 255, 255, 0.78)', flexShrink: 1 },
  status: { fontFamily: typography.fonts.medium, color: GOLD },
  timer: { fontFamily: typography.fonts.semibold, color: '#FFFFFF', letterSpacing: 1 },
  hint: { fontFamily: typography.fonts.regular, color: 'rgba(255, 255, 255, 0.75)' },
  connected: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(34, 164, 93, 0.22)' },
  dot: { backgroundColor: '#4ADE80' },
  connectedText: { fontFamily: typography.fonts.semibold, color: '#BBF7D0' },
  bottom: { alignItems: 'center', width: '100%' },
  row: { flexDirection: 'row', justifyContent: 'center' },
});
