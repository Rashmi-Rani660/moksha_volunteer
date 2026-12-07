import React, { useEffect, useRef, useState } from 'react';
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
import { CallPerson, clockOf } from '../callData';
import { accept, getCallState, hangUp, reject, startCall, toggleMute, toggleSpeaker, useCall } from '../callManager';

/**
 * Team audio call: one screen for every stage of the call this phone is on (callManager):
 *   outgoing:  Calling… → Ringing… → (answered) Connecting… → active
 *   incoming:  Accept → Connecting… → active, Reject → back
 *   active:    timer from the real audio connection, Mute (microphone track), Speaker (audio route), End
 *   ended:     how it ended for a moment, then back to where the call started
 * Opened with { person, direction: 'outgoing' } it places the call; otherwise it shows the call going on.
 */

const GOLD = '#F5D36B';
/** Opened with no call (e.g. the call ended while the app was starting): leave after this long */
const NOTHING_TO_SHOW_MS = 8000;

const NOBODY: CallPerson = { id: '', name: '', role: 'staff', designation: '', department: '', avatarUrl: '', phone: '' };

export const TeamCallScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'TeamCall'>>();
  const { params } = useRoute<ScreenRouteProp<'TeamCall'>>();
  const { s, fst: fs, width, height } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const call = useCall();
  const { phase, muted, route } = call;
  const person = call.person ?? params?.person ?? NOBODY;
  const direction = call.person ? call.direction : params?.direction ?? 'outgoing';
  const speaker = route === 'speaker';
  const [seconds, setSeconds] = useState(0);
  const hadCall = useRef(false);

  // Opened from a contact: place the call (once)
  useEffect(() => {
    const current = getCallState();
    if (params?.person && params.direction === 'outgoing' && (current.phase === 'idle' || current.phase === 'ended')) {
      startCall(params.person);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The call is over (manager back to idle): leave the screen
  useEffect(() => {
    if (phase !== 'idle') {
      hadCall.current = true;
      return undefined;
    }
    const leave = () => {
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
      }
    };
    if (hadCall.current) {
      leave();
      return undefined;
    }
    const timer = setTimeout(leave, NOTHING_TO_SHOW_MS);
    return () => clearTimeout(timer);
  }, [navigation, phase]);

  // Call timer from when the audio connected (the server's time)
  useEffect(() => {
    if (!call.connectedAt || (phase !== 'active' && phase !== 'reconnecting')) {
      return undefined;
    }
    const tick = () => setSeconds(Math.max(0, Math.floor((Date.now() - (call.connectedAt ?? Date.now())) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [call.connectedAt, phase]);

  // Android back button: ends (or rejects) the call instead of leaving it running
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (phase === 'ended') {
        return true;
      }
      if (phase === 'idle') {
        return false;
      }
      if (phase === 'incoming') {
        reject();
      } else {
        hangUp();
      }
      return true;
    });
    return () => sub.remove();
  }, [phase]);

  const talking = phase === 'active' || phase === 'reconnecting' || phase === 'connecting';
  const endedSeconds = call.durationSec;

  const role = t(person.role === 'volunteer' ? 'Volunteer' : 'Staff');
  const detail = [person.designation, person.department].filter(Boolean).filter(text => text !== role && text !== 'Volunteer').join('  •  ');

  const status =
    phase === 'calling'
      ? t('Calling…')
      : phase === 'ringing'
      ? t('Ringing…')
      : phase === 'incoming'
      ? t('Incoming Audio Call')
      : phase === 'connecting'
      ? t('Connecting…')
      : phase === 'reconnecting'
      ? t('Reconnecting…')
      : phase === 'active'
      ? clockOf(seconds)
      : phase === 'ended'
      ? endedSeconds > 0
        ? `${call.endedLabel ?? t('Call ended')}  •  ${clockOf(endedSeconds)}`
        : call.endedLabel ?? (direction === 'incoming' ? t('Call declined') : t('Call ended'))
      : '';

  const avatarSize = Math.min(s(330), width * 0.46, height * 0.25);
  const button = Math.min(s(150), 76);
  const barButton = Math.min(s(124), 60);
  const icon = button * 0.42;
  const barIcon = barButton * 0.44;
  const label = Math.max(fs(22), 12);
  const ringingPhase = phase === 'calling' || phase === 'ringing' || phase === 'incoming';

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
          <RadialGradient id="callGlow" cx="50%" cy="48%" r="45%">
            <Stop offset="0" stopColor={GOLD} stopOpacity="0.2" />
            <Stop offset="1" stopColor={GOLD} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#callBg)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#callGlow)" />
      </Svg>

      <View style={[styles.content, { paddingTop: insets.top + s(46), paddingBottom: insets.bottom + s(44) }]}>
        {/* Top: what kind of call, who, and where the call is */}
        <View style={styles.top}>
          <Text allowFontScaling={false} style={[styles.kind, { fontSize: Math.max(fs(21), 12) }]}>
            {t('Moksha Sewa')}  •  {t('Audio Call')}
          </Text>
          <Text allowFontScaling={false} numberOfLines={2} style={[styles.name, { fontSize: Math.max(fs(56), 26), marginTop: s(12), paddingHorizontal: s(40) }]}>
            {person.name}
          </Text>
          <View style={[styles.roleRow, { marginTop: s(8) }]}>
            <View style={[styles.roleBadge, person.role === 'volunteer' ? styles.roleVolunteer : styles.roleStaff, { borderRadius: s(8), paddingHorizontal: s(14), paddingVertical: s(3) }]}>
              <Text allowFontScaling={false} style={[styles.roleText, { fontSize: Math.max(fs(18), 10) }]}>
                {role.toUpperCase()}
              </Text>
            </View>
            {detail ? (
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.detail, { fontSize: Math.max(fs(22), 12), marginLeft: s(12) }]}>
                {detail}
              </Text>
            ) : null}
          </View>
          <Text
            allowFontScaling={false}
            style={[phase === 'active' ? styles.timer : styles.status, { fontSize: phase === 'active' ? Math.max(fs(32), 17) : Math.max(fs(27), 15), marginTop: s(14) }]}
          >
            {status}
          </Text>
          {/* Both people always see that the call is recorded */}
          {call.recording && talking && (
            <View style={[styles.rec, { marginTop: s(14), borderRadius: s(30), paddingHorizontal: s(18), paddingVertical: s(6) }]}>
              <View style={[styles.recDot, { width: s(16), height: s(16), borderRadius: s(8) }]} />
              <Text allowFontScaling={false} style={[styles.recText, { fontSize: Math.max(fs(19), 11), marginLeft: s(10) }]}>
                REC  •  {t('Call is being recorded')}
              </Text>
            </View>
          )}
        </View>

        {/* Middle: the photo; rings while it rings */}
        <View style={styles.middle}>
          <CallAvatar person={person} size={avatarSize} pulsing={ringingPhase || phase === 'connecting' || phase === 'reconnecting'} />
          {talking && (muted || speaker || route === 'bluetooth') && (
            <Text allowFontScaling={false} style={[styles.hint, { fontSize: Math.max(fs(20), 11) }]}>
              {[muted ? t('Microphone off') : '', speaker ? t('Speaker on') : '', route === 'bluetooth' ? t('Bluetooth') : ''].filter(Boolean).join('  •  ')}
            </Text>
          )}
        </View>

        {/* Bottom: incoming = Decline left, Accept right; otherwise the call bar (Speaker, Mute, End) */}
        <View style={styles.bottom}>
          {phase === 'incoming' && (
            <View style={[styles.answerRow, { paddingHorizontal: s(90) }]}>
              <CallControl tone="red" label={t('Decline')} size={button} fontSize={label} icon={<EndCallIcon size={icon} />} onPress={reject} />
              <CallControl tone="green" label={t('Accept')} size={button} fontSize={label} icon={<HandsetIcon size={icon} />} onPress={accept} />
            </View>
          )}

          {(phase === 'calling' || phase === 'ringing' || talking) && (
            <View style={[styles.bar, { borderRadius: s(60), paddingHorizontal: s(40), paddingVertical: s(22), marginHorizontal: s(50) }]}>
              <CallControl
                tone="toggle"
                active={speaker}
                showLabel={false}
                label={speaker ? t('Speaker on') : t('Speaker')}
                size={barButton}
                fontSize={label}
                icon={<VolumeIcon size={barIcon} color={speaker ? '#0E2B66' : '#FFFFFF'} />}
                onPress={toggleSpeaker}
              />
              <CallControl
                tone="toggle"
                active={muted}
                showLabel={false}
                label={muted ? t('Unmute') : t('Mute')}
                size={barButton}
                fontSize={label}
                icon={<MicIcon size={barIcon} color={muted ? '#0E2B66' : '#FFFFFF'} muted={muted} />}
                onPress={toggleMute}
                disabled={!talking}
              />
              <CallControl tone="red" showLabel={false} label={t('End Call')} size={barButton} fontSize={label} icon={<EndCallIcon size={barIcon} />} onPress={hangUp} />
            </View>
          )}

          {phase === 'ended' && <View style={{ height: button }} />}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E2B66' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'space-between' },
  top: { alignItems: 'center', width: '100%' },
  kind: { fontFamily: typography.fonts.medium, color: 'rgba(255, 255, 255, 0.75)', letterSpacing: 0.3 },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', width: '100%' },
  name: { fontFamily: typography.fonts.bold, color: '#FFFFFF', textAlign: 'center' },
  roleRow: { flexDirection: 'row', alignItems: 'center', maxWidth: '90%' },
  roleBadge: { borderWidth: 1 },
  roleStaff: { backgroundColor: 'rgba(220, 235, 250, 0.18)', borderColor: 'rgba(220, 235, 250, 0.5)' },
  roleVolunteer: { backgroundColor: 'rgba(34, 164, 93, 0.25)', borderColor: 'rgba(120, 220, 160, 0.6)' },
  roleText: { fontFamily: typography.fonts.bold, color: '#FFFFFF', letterSpacing: 0.8 },
  detail: { fontFamily: typography.fonts.regular, color: 'rgba(255, 255, 255, 0.78)', flexShrink: 1 },
  status: { fontFamily: typography.fonts.medium, color: GOLD },
  timer: { fontFamily: typography.fonts.semibold, color: '#FFFFFF', letterSpacing: 1 },
  rec: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(229, 57, 53, 0.22)', borderWidth: 1, borderColor: 'rgba(255, 138, 128, 0.55)' },
  recDot: { backgroundColor: '#FF5252' },
  recText: { fontFamily: typography.fonts.semibold, color: '#FFE3E0', letterSpacing: 0.3 },
  hint: { fontFamily: typography.fonts.regular, color: 'rgba(255, 255, 255, 0.75)', marginTop: 4 },
  bottom: { alignItems: 'center', width: '100%' },
  answerRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    alignSelf: 'stretch',
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
});
