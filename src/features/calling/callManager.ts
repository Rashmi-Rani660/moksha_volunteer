import { useSyncExternalStore } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import { MediaStream, RTCIceCandidate, RTCPeerConnection, RTCSessionDescription, mediaDevices } from 'react-native-webrtc';
import type { Socket } from 'socket.io-client';
import { tr } from '../../i18n';
import { API_BASE_URL } from '../../services/api/endpoints';
import { apiClient } from '../../services/api/apiClient';
import { getTeamSocket, onTeamSocket } from '../messages/teamChat';
import { CallPerson, clearCallHistory, refreshLoadedHistory } from './callData';
import { clearRecordingQueue, setRecordingMuted, startCallRecording, stopCallRecording, uploadPendingRecordings } from './callRecording';
import { AudioRoute, CallNativeAction, teamCallNative } from './native/teamCallNative';
import { callApi, IceConfig } from './services/callApi';

/**
 * Team audio calls — the one call this phone is on (AudioCallManager).
 *
 *   Signaling   the team chat's signed-in socket (backend modules/teamCall): call:initiate, call:accept,
 *               call:offer / call:answer / call:ice-candidate, call:end …, every step checked by the server
 *   Voice       WebRTC (react-native-webrtc), audio only; STUN + TURN with short-lived credentials from
 *               GET /team-calls/ice-servers
 *   Android     audio routing, ringtone, the incoming / ongoing / missed call notifications (teamCallNative)
 *
 * The caller makes the WebRTC offer once the call is answered; "Connected" and the timer start only
 * when the audio connection is really up (connectionState "connected"), and the talk time is the
 * server's. One state object, read by the screens with useCall(); listeners live on each socket once.
 */

export type CallPhase =
  | 'idle'
  | 'calling' // placing the call (server not answered yet, or no phone ringing yet)
  | 'ringing' // the other phone rings
  | 'incoming' // someone calls this phone
  | 'connecting' // answered, WebRTC connecting
  | 'active' // talking
  | 'reconnecting' // the connection dropped, trying again
  | 'ended'; // over (shown for a moment)

export interface CallState {
  phase: CallPhase;
  callId: string | null;
  direction: 'incoming' | 'outgoing';
  person: CallPerson | null;
  muted: boolean;
  route: AudioRoute;
  routes: AudioRoute[];
  /** When the audio connected (ms, the server's): the timer counts from here */
  connectedAt: number | null;
  /** How the call ended, for the "Call ended" line */
  endedLabel: string | null;
  durationSec: number;
  /** Answered from the notification while the app was starting: accept as soon as the socket is up */
  autoAccept: boolean;
  /** The call is being recorded (both people see "REC") */
  recording: boolean;
}

const IDLE: CallState = {
  phase: 'idle',
  callId: null,
  direction: 'outgoing',
  person: null,
  muted: false,
  route: 'earpiece',
  routes: ['earpiece', 'speaker'],
  connectedAt: null,
  endedLabel: null,
  durationSec: 0,
  autoAccept: false,
  recording: false,
};

/** How long "Call ended" stays on screen */
export const ENDED_SCREEN_MS = 1600;
/** Answered but no audio connection after this long: the call fails (no route between the phones) */
const CONNECT_TIMEOUT_MS = 30_000;
/** The connection dropped: the caller restarts ICE after this long */
const ICE_RESTART_AFTER_MS = 3_000;
/** Dropped and not back after this long: the call ends */
const RECONNECT_GIVE_UP_MS = 30_000;

const FALLBACK_ICE: IceConfig = {
  iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }],
  ttlSec: 0,
  turn: false,
};

// ---- state -----------------------------------------------------------------------------------------

let state: CallState = IDLE;
const listeners = new Set<() => void>();
const set = (patch: Partial<CallState>) => {
  state = { ...state, ...patch };
  listeners.forEach(listener => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const useCall = (): CallState => useSyncExternalStore(subscribe, () => state);
export const getCallState = () => state;

/** Messages for the person (a toast / the call screen's line) */
type Notice = { message: string };
const noticeListeners = new Set<(notice: Notice) => void>();
export const onCallNotice = (listener: (notice: Notice) => void) => {
  noticeListeners.add(listener);
  return () => {
    noticeListeners.delete(listener);
  };
};
const notice = (message: string) => noticeListeners.forEach(listener => listener({ message }));

/** Where the app should go (CallHost navigates) */
export type CallNavigation = { screen: 'TeamCall' } | { screen: 'TeamCallHistory' };
const navListeners = new Set<(nav: CallNavigation) => void>();
export const onCallNavigate = (listener: (nav: CallNavigation) => void) => {
  navListeners.add(listener);
  return () => {
    navListeners.delete(listener);
  };
};
const navigate = (nav: CallNavigation) => navListeners.forEach(listener => listener(nav));

// ---- WebRTC ------------------------------------------------------------------------------------------

let pc: RTCPeerConnection | null = null;
let localStream: MediaStream | null = null;
let ice: IceConfig | null = null;
let pendingCandidates: Array<{ candidate: string; sdpMid: string | null; sdpMLineIndex: number | null }> = [];
let pendingOffer: { type: 'offer'; sdp: string } | null = null;
let connectTimer: ReturnType<typeof setTimeout> | null = null;
let restartTimer: ReturnType<typeof setTimeout> | null = null;
let giveUpTimer: ReturnType<typeof setTimeout> | null = null;
let endedTimer: ReturnType<typeof setTimeout> | null = null;
let incomingExpiry: ReturnType<typeof setTimeout> | null = null;
let iceRestarts = 0;
/** Push data of the incoming call (for the notification shown while the app is in the background) */
let incomingData: Record<string, string> | null = null;

const clearTimer = (timer: ReturnType<typeof setTimeout> | null) => {
  if (timer) {
    clearTimeout(timer);
  }
  return null;
};

const isCaller = () => state.direction === 'outgoing';

const loadIce = async (): Promise<IceConfig> => {
  try {
    const config = await callApi.iceServers();
    return config?.iceServers?.length ? config : FALLBACK_ICE;
  } catch {
    return FALLBACK_ICE;
  }
};

const ensureMicrophone = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') {
    return true;
  }
  const permission = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
  if (await PermissionsAndroid.check(permission)) {
    return true;
  }
  const result = await PermissionsAndroid.request(permission, {
    title: tr('Microphone permission'),
    message: tr('Moksha Sewa needs the microphone so the other person can hear you on the call.'),
    buttonPositive: tr('Allow'),
    buttonNegative: tr('Not now'),
  });
  return result === PermissionsAndroid.RESULTS.GRANTED;
};

const openMicrophone = async () => {
  if (localStream) {
    return localStream;
  }
  localStream = (await mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } as any,
    video: false,
  })) as MediaStream;
  localStream.getAudioTracks().forEach(track => {
    track.enabled = !state.muted;
  });
  return localStream;
};

const createPeer = () => {
  if (pc) {
    return pc;
  }
  const peer = new RTCPeerConnection({
    iceServers: (ice ?? FALLBACK_ICE).iceServers as any,
    bundlePolicy: 'max-bundle',
    rtcpMuxPolicy: 'require',
  } as any);
  pc = peer;
  localStream?.getTracks().forEach(track => peer.addTrack(track, localStream!));

  (peer as any).addEventListener('icecandidate', (event: any) => {
    const c = event?.candidate;
    if (!c || pc !== peer || !state.callId) {
      return;
    }
    send('call:ice-candidate', {
      callId: state.callId,
      candidate: { candidate: c.candidate, sdpMid: c.sdpMid ?? null, sdpMLineIndex: c.sdpMLineIndex ?? null },
    });
  });

  (peer as any).addEventListener('connectionstatechange', () => {
    if (pc !== peer) {
      return;
    }
    onConnectionState(peer.connectionState as string);
  });

  // Remote audio tracks play by themselves on Android; nothing to attach
  return peer;
};

const onConnectionState = (connection: string) => {
  if (connection === 'connected') {
    connectTimer = clearTimer(connectTimer);
    restartTimer = clearTimer(restartTimer);
    giveUpTimer = clearTimer(giveUpTimer);
    iceRestarts = 0;
    if (state.phase !== 'active') {
      const connectedAt = state.connectedAt ?? Date.now();
      set({ phase: 'active', connectedAt });
      if (state.callId) {
        send('call:connected', { callId: state.callId });
        teamCallNative.startOngoing(state.callId, state.person?.name ?? '', connectedAt);
      }
    }
    return;
  }
  if (connection === 'disconnected' || connection === 'failed') {
    if (state.phase === 'active') {
      set({ phase: 'reconnecting' });
    }
    if (!giveUpTimer) {
      giveUpTimer = setTimeout(() => {
        giveUpTimer = null;
        if (state.phase === 'reconnecting' || state.phase === 'connecting') {
          failCall('connection_lost', tr('The connection was lost.'));
        }
      }, RECONNECT_GIVE_UP_MS);
    }
    if (isCaller()) {
      restartTimer = clearTimer(restartTimer);
      restartTimer = setTimeout(restartIce, connection === 'failed' ? 0 : ICE_RESTART_AFTER_MS);
    }
  }
};

/** The caller offers again with new ICE (network switched, Wi-Fi → mobile data, the other phone came back) */
const restartIce = async () => {
  restartTimer = null;
  if (!pc || !state.callId || !isCaller() || iceRestarts >= 3) {
    return;
  }
  iceRestarts += 1;
  try {
    // Fresh TURN credentials too, in case the network needs the relay now
    ice = await loadIce();
    try {
      (pc as any).setConfiguration?.({ iceServers: ice.iceServers });
    } catch {
      // older engines: keep the first servers
    }
    const offer = await pc.createOffer({ iceRestart: true } as any);
    await pc.setLocalDescription(offer);
    send('call:offer', { callId: state.callId, sdp: { type: 'offer', sdp: offer.sdp }, restart: true });
  } catch {
    // the give-up timer ends the call if nothing works
  }
};

const addRemoteCandidate = async (candidate: { candidate: string; sdpMid: string | null; sdpMLineIndex: number | null }) => {
  if (!pc || !pc.remoteDescription) {
    pendingCandidates.push(candidate);
    return;
  }
  try {
    await pc.addIceCandidate(new RTCIceCandidate(candidate as any));
  } catch {
    // a candidate of an old ICE round: harmless
  }
};

const flushCandidates = async () => {
  const queued = pendingCandidates;
  pendingCandidates = [];
  for (const candidate of queued) {
    await addRemoteCandidate(candidate);
  }
};

/** The receiver answers the caller's offer (also a restart offer) */
const answerOffer = async (sdp: { type: 'offer'; sdp: string }) => {
  if (!pc) {
    pendingOffer = sdp;
    return;
  }
  try {
    await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    await flushCandidates();
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    send('call:answer', { callId: state.callId, sdp: { type: 'answer', sdp: answer.sdp } });
  } catch {
    failCall('sdp_failed', tr('The call could not connect.'));
  }
};

const closeMedia = () => {
  stopCallRecording().catch(() => {});
  connectTimer = clearTimer(connectTimer);
  restartTimer = clearTimer(restartTimer);
  giveUpTimer = clearTimer(giveUpTimer);
  incomingExpiry = clearTimer(incomingExpiry);
  if (pc) {
    try {
      pc.close();
    } catch {
      // already closed
    }
    pc = null;
  }
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
    try {
      (localStream as any).release?.();
    } catch {
      // released
    }
    localStream = null;
  }
  pendingCandidates = [];
  pendingOffer = null;
  iceRestarts = 0;
  ice = null;
  incomingData = null;
  teamCallNative.stopRinging();
  teamCallNative.stopCallAudio();
  teamCallNative.stopOngoing();
  teamCallNative.showOverLockScreen(false);
};

const startAudio = async () => {
  try {
    const audio = await teamCallNative.startCallAudio();
    set({ route: audio.route, routes: audio.available });
  } catch {
    // the call still works on the default route
  }
};

// ---- the socket ----------------------------------------------------------------------------------------

type Ack = { ok: boolean; code?: string; message?: string; call?: any };

/** An event with an answer from the server (or an error when offline / no answer in time) */
const request = (event: string, payload: unknown, timeoutMs = 10_000): Promise<Ack> =>
  new Promise(resolve => {
    const socket = getTeamSocket();
    if (!socket || !socket.connected) {
      resolve({ ok: false, code: 'offline', message: tr('No internet connection. Please check your network.') });
      return;
    }
    socket.timeout(timeoutMs).emit(event, payload, (err: unknown, result: Ack) => {
      resolve(err ? { ok: false, code: 'no_response', message: tr('The server did not respond. Please try again.') } : result ?? { ok: false });
    });
  });

const send = (event: string, payload: unknown) => {
  const socket = getTeamSocket();
  if (socket?.connected) {
    socket.emit(event, payload);
  }
};

const mine = (payload: any) => Boolean(payload?.callId && payload.callId === state.callId);

/** What the person reads when the call cannot be placed */
const ERROR_TEXT: Record<string, string> = {
  busy: 'This person is on another call.',
  unavailable: 'This person cannot be reached right now. Please try later.',
  not_allowed: 'You cannot call this person.',
  already_in_call: 'You are already on a call.',
  rate_limited: 'Too many calls. Please wait a minute and try again.',
  invalid: 'This person cannot be called.',
};

const attached = new WeakSet<Socket>();

const attach = (socket: Socket) => {
  if (attached.has(socket)) {
    return;
  }
  attached.add(socket);

  socket.on('connect', onSocketConnected);
  if (socket.connected) {
    // Connected before calls were set up (app start): do what a connect does
    setTimeout(onSocketConnected, 0);
  }
  socket.on('call:incoming', onIncoming);
  socket.on('call:ringing', (p: any) => {
    if (mine(p) && state.phase === 'calling') {
      set({ phase: 'ringing' });
    }
  });
  socket.on('call:accept', onAnswered);
  socket.on('call:reject', (p: any) => mine(p) && finish(tr('Call declined'), p));
  socket.on('call:cancel', (p: any) => {
    if (mine(p)) {
      missedHere(p);
    }
  });
  socket.on('call:missed', (p: any) => {
    if (mine(p)) {
      missedHere(p);
    }
  });
  socket.on('call:timeout', (p: any) => mine(p) && finish(tr('No answer'), p));
  socket.on('call:failed', (p: any) => mine(p) && finish(tr('Call failed'), p));
  socket.on('call:end', (p: any) => {
    if (!mine(p)) {
      return;
    }
    if (p.reason === 'answered_elsewhere') {
      finish(tr('Answered on another device'), p, { quiet: true });
    } else {
      finish(state.phase === 'incoming' ? tr('Call declined') : tr('Call ended'), p);
    }
  });
  socket.on('call:offer', (p: any) => {
    if (mine(p) && !isCaller() && p.sdp?.type === 'offer') {
      answerOffer(p.sdp);
    }
  });
  socket.on('call:answer', async (p: any) => {
    if (!mine(p) || !isCaller() || !pc || p.sdp?.type !== 'answer') {
      return;
    }
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(p.sdp));
      await flushCandidates();
    } catch {
      failCall('sdp_failed', tr('The call could not connect.'));
    }
  });
  socket.on('call:ice-candidate', (p: any) => {
    if (mine(p) && p.candidate?.candidate) {
      addRemoteCandidate(p.candidate);
    }
  });
  socket.on('call:connected', (p: any) => {
    // The server's time: both phones show the same talk time
    if (mine(p) && typeof p.connectedAt === 'number') {
      set({ connectedAt: p.connectedAt });
    }
    // The server records this call: this phone records its own microphone, both see "REC"
    if (mine(p) && p.recording === true && state.callId) {
      set({ recording: true });
      startCallRecording(state.callId, state.muted).catch(() => {});
    }
  });
  socket.on('call:peer-reconnecting', (p: any) => {
    if (mine(p) && state.phase === 'active') {
      set({ phase: 'reconnecting' });
    }
  });
  socket.on('call:peer-reconnected', (p: any) => {
    if (mine(p) && isCaller()) {
      iceRestarts = 0;
      restartIce();
    }
  });
};

/** The socket (re)connected: carry the call over to it, or pick up a call that rang meanwhile */
const onSocketConnected = async () => {
  // Recordings of earlier calls that could not be sent (offline): send them now
  uploadPendingRecordings().catch(() => {});
  if (state.callId && ['calling', 'ringing', 'connecting', 'active', 'reconnecting'].includes(state.phase)) {
    const result = await request('call:rejoin', { callId: state.callId });
    if (!result.ok) {
      finish(tr('Call ended'), null);
      return;
    }
    if (isCaller() && result.call?.status === 'accepted' && pc) {
      iceRestarts = 0;
      restartIce();
    }
    return;
  }
  if (state.phase === 'incoming' && state.autoAccept) {
    accept();
    return;
  }
  if (state.phase === 'idle' || state.phase === 'ended') {
    // A call that is still ringing for me (its event came while the socket was away), or one this
    // phone lost (the app was restarted mid-call): show the first, close the second
    const current = await request('call:current', {});
    const call = current.ok ? current.call : null;
    if (!call || state.phase !== 'idle') {
      return;
    }
    if (call.direction === 'incoming' && (call.status === 'initiated' || call.status === 'ringing')) {
      onIncoming({ callId: call.callId, caller: call.caller, initiatedAt: call.initiatedAt, expiresAt: call.expiresAt });
    } else if (call.status === 'accepted') {
      send('call:end', { callId: call.callId });
    }
  }
};

// ---- placing a call ------------------------------------------------------------------------------------

const reset = () => {
  endedTimer = clearTimer(endedTimer);
  state = IDLE;
  listeners.forEach(listener => listener());
};

/** Calls a staff member or volunteer. Resolves once the call is placed (or could not be). */
export const startCall = async (person: CallPerson): Promise<void> => {
  if (state.phase !== 'idle' && state.phase !== 'ended') {
    notice(tr('You are already on a call.'));
    return;
  }
  reset();
  set({ phase: 'calling', direction: 'outgoing', person, callId: null });
  navigate({ screen: 'TeamCall' });

  if (!(await ensureMicrophone())) {
    finish(tr('Microphone permission denied'), null, { message: tr('Allow the microphone in Settings to make calls.') });
    return;
  }
  if (!getTeamSocket()?.connected) {
    finish(tr('Call failed'), null, { message: tr('No internet connection. Please check your network.') });
    return;
  }
  try {
    [ice] = await Promise.all([loadIce(), openMicrophone()]);
  } catch {
    finish(tr('Call failed'), null, { message: tr('The microphone could not be opened.') });
    return;
  }
  // Read again after the awaits: the person may have hung up meanwhile
  if (getCallState().phase !== 'calling' || getCallState().callId) {
    return;
  }
  await startAudio();
  const result = await request('call:initiate', { receiverId: person.id });
  if (getCallState().phase !== 'calling') {
    // Hung up while the server was placing it
    if (result.ok && result.call?.callId) {
      send('call:cancel', { callId: result.call.callId });
    }
    return;
  }
  if (!result.ok) {
    const label = result.code === 'busy' ? tr('Busy') : result.code === 'unavailable' ? tr('Unavailable') : tr('Call failed');
    finish(label, null, { message: tr(ERROR_TEXT[result.code ?? ''] ?? result.message ?? 'The call could not be placed.') });
    return;
  }
  set({ callId: result.call.callId });
};

/** The receiver answered: the caller offers the audio */
const onAnswered = async (p: any) => {
  if (!mine(p) || !isCaller()) {
    return;
  }
  set({ phase: 'connecting' });
  connectTimer = clearTimer(connectTimer);
  connectTimer = setTimeout(() => failCall('connect_timeout', tr('The call could not connect. Please check your internet.')), CONNECT_TIMEOUT_MS);
  try {
    const peer = createPeer();
    const offer = await peer.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: false } as any);
    await peer.setLocalDescription(offer);
    send('call:offer', { callId: state.callId, sdp: { type: 'offer', sdp: offer.sdp } });
  } catch {
    failCall('sdp_failed', tr('The call could not connect.'));
  }
};

// ---- receiving a call ----------------------------------------------------------------------------------

const personFromCaller = (caller: any): CallPerson => ({
  id: String(caller?.id ?? ''),
  name: String(caller?.name ?? tr('Team member')),
  role: caller?.role === 'volunteer' ? 'volunteer' : 'staff',
  designation: String(caller?.designation ?? ''),
  department: String(caller?.department ?? ''),
  avatarUrl: String(caller?.avatarUrl ?? ''),
  phone: String(caller?.phone ?? ''),
});

const ringHere = () => {
  if (AppState.currentState === 'active') {
    if (state.callId) {
      teamCallNative.dismissIncoming(state.callId);
    }
    teamCallNative.startRinging();
  } else if (incomingData) {
    teamCallNative.stopRinging();
    teamCallNative.showIncoming(incomingData);
  }
};

const onIncoming = (p: any) => {
  if (!p?.callId) {
    return;
  }
  if (state.callId === p.callId) {
    return;
  }
  if (state.phase !== 'idle' && state.phase !== 'ended') {
    return; // the server already counts this phone's person as busy; nothing to show
  }
  reset();
  const person = personFromCaller(p.caller);
  incomingData = {
    callId: p.callId,
    callerId: person.id,
    callerName: person.name,
    callerRole: person.role,
    callerAvatar: person.avatarUrl,
    callerDetail: [person.designation, person.department].filter(Boolean).join(' • '),
    expiresAt: String(p.expiresAt ?? Date.now() + 45_000),
    actionToken: '',
  };
  set({ phase: 'incoming', direction: 'incoming', callId: p.callId, person });
  send('call:ringing', { callId: p.callId });
  scheduleIncomingExpiry(p.expiresAt);
  ringHere();
  navigate({ screen: 'TeamCall' });
};

const scheduleIncomingExpiry = (expiresAt?: number) => {
  incomingExpiry = clearTimer(incomingExpiry);
  const left = (Number(expiresAt) || Date.now() + 45_000) - Date.now() + 3_000;
  incomingExpiry = setTimeout(() => {
    if (state.phase === 'incoming') {
      missedHere({ callId: state.callId });
    }
  }, Math.max(1_000, left));
};

/** The receiver answers (the screen's Accept, or Answer in the notification) */
export const accept = async (): Promise<void> => {
  if (state.phase !== 'incoming' || !state.callId) {
    return;
  }
  const callId = state.callId;
  teamCallNative.stopRinging();
  teamCallNative.dismissIncoming(callId);
  if (!getTeamSocket()?.connected) {
    // Opened from the notification and the socket is still connecting: answer once it is up
    set({ autoAccept: true });
    return;
  }
  set({ phase: 'connecting', autoAccept: false });
  if (!(await ensureMicrophone())) {
    send('call:reject', { callId });
    finish(tr('Microphone permission denied'), null, { message: tr('Allow the microphone in Settings to take calls.') });
    return;
  }
  try {
    [ice] = await Promise.all([loadIce(), openMicrophone()]);
  } catch {
    send('call:reject', { callId });
    finish(tr('Call failed'), null, { message: tr('The microphone could not be opened.') });
    return;
  }
  if (getCallState().callId !== callId || getCallState().phase !== 'connecting') {
    return;
  }
  await startAudio();
  const result = await request('call:accept', { callId });
  if (!result.ok) {
    finish(
      result.code === 'answered_elsewhere' ? tr('Answered on another device') : tr('Call ended'),
      null,
      result.code === 'answered_elsewhere' ? { quiet: true } : { message: tr(result.message ?? 'This call has ended.') },
    );
    return;
  }
  createPeer();
  connectTimer = clearTimer(connectTimer);
  connectTimer = setTimeout(() => failCall('connect_timeout', tr('The call could not connect. Please check your internet.')), CONNECT_TIMEOUT_MS);
  if (pendingOffer) {
    const offer = pendingOffer;
    pendingOffer = null;
    answerOffer(offer);
  }
};

export const reject = async (): Promise<void> => {
  if (state.phase !== 'incoming' || !state.callId) {
    return;
  }
  const callId = state.callId;
  const result = await request('call:reject', { callId });
  if (!result.ok) {
    callApi.reject(callId).catch(() => {});
  }
  finish(tr('Call declined'), null);
};

/** The red button: cancel (still ringing), decline (incoming) or hang up (talking) */
export const hangUp = async (): Promise<void> => {
  const { phase, callId } = state;
  if (phase === 'incoming') {
    return reject();
  }
  if (phase === 'idle' || phase === 'ended') {
    return;
  }
  if (!callId) {
    // Still placing it: startCall cancels it when the server answers
    finish(tr('Call cancelled'), null);
    return;
  }
  const ringingStill = phase === 'calling' || phase === 'ringing';
  const result = await request(ringingStill ? 'call:cancel' : 'call:end', { callId }, 6_000);
  if (!result.ok) {
    callApi.end(callId).catch(() => {});
  }
  finish(ringingStill ? tr('Call cancelled') : tr('Call ended'), result.call ?? null);
};

const failCall = (reason: string, message: string) => {
  if (state.callId) {
    send('call:failed', { callId: state.callId, reason });
  }
  finish(tr('Call failed'), null, { message });
};

/** An incoming call this phone did not answer (the caller hung up, or nobody answered in time) */
const missedHere = (p: any) => {
  const wasIncoming = state.phase === 'incoming' && state.direction === 'incoming';
  if (wasIncoming && AppState.currentState !== 'active' && state.callId) {
    teamCallNative.showMissed(state.callId, state.person?.name ?? '');
  }
  finish(wasIncoming ? tr('Missed call') : tr('Call ended'), p);
};

/** The call is over: release everything, show how it ended for a moment, then go idle */
const finish = (label: string, info: any, options?: { message?: string; quiet?: boolean }) => {
  if (state.phase === 'idle' || state.phase === 'ended') {
    return;
  }
  const callId = state.callId;
  closeMedia();
  if (callId) {
    teamCallNative.endIncoming(callId);
  }
  const durationSec =
    typeof info?.durationSec === 'number'
      ? info.durationSec
      : state.connectedAt
      ? Math.max(0, Math.round((Date.now() - state.connectedAt) / 1000))
      : 0;
  set({ phase: 'ended', endedLabel: label, durationSec, autoAccept: false });
  if (options?.message) {
    notice(options.message);
  }
  if (callId && !options?.quiet) {
    // The server saved it: the open history tabs show it
    setTimeout(refreshLoadedHistory, 800);
  }
  endedTimer = clearTimer(endedTimer);
  endedTimer = setTimeout(reset, options?.quiet ? 300 : ENDED_SCREEN_MS);
};

// ---- the buttons during a call -----------------------------------------------------------------------

export const toggleMute = () => {
  const muted = !state.muted;
  localStream?.getAudioTracks().forEach(track => {
    track.enabled = !muted;
  });
  set({ muted });
  // Said on mute is not recorded either
  setRecordingMuted(muted);
};

/** Speaker on / off (off = a Bluetooth or wired headset if there is one, else the earpiece) */
export const toggleSpeaker = async () => {
  const target: AudioRoute =
    state.route === 'speaker' ? (state.routes.includes('bluetooth') ? 'bluetooth' : state.routes.includes('wired') ? 'wired' : 'earpiece') : 'speaker';
  await setRoute(target);
};

export const setRoute = async (route: AudioRoute) => {
  try {
    const audio = await teamCallNative.setAudioRoute(route);
    set({ route: audio.route, routes: audio.available });
  } catch {
    // keep the current route
  }
};

// ---- notifications tapped ------------------------------------------------------------------------------

const handleNativeAction = (action: CallNativeAction | null) => {
  if (!action) {
    return;
  }
  const kind = action.type ?? 'action';
  if (kind === 'hangup') {
    if (action.callId === state.callId) {
      hangUp();
    }
    return;
  }
  if (kind === 'decline') {
    if (action.callId === state.callId && state.phase === 'incoming') {
      reject();
    }
    return;
  }
  if (action.action === 'history') {
    navigate({ screen: 'TeamCallHistory' });
    return;
  }
  const callId = action.callId;
  if (!callId) {
    return;
  }
  const answer = action.action === 'accept';
  if (state.callId === callId) {
    navigate({ screen: 'TeamCall' });
    if (answer && state.phase === 'incoming') {
      accept();
    } else if (state.phase === 'incoming') {
      ringHere();
    }
    return;
  }
  if (state.phase !== 'idle' && state.phase !== 'ended') {
    return;
  }
  // Opened from the push while the app was closed: the call as the push described it
  const expiresAt = Number(action.expiresAt) || 0;
  if (expiresAt && expiresAt < Date.now()) {
    notice(tr('This call has ended.'));
    navigate({ screen: 'TeamCallHistory' });
    return;
  }
  reset();
  const [designation, department] = String(action.callerDetail ?? '').split(' • ');
  const person = personFromCaller({
    id: action.callerId,
    name: action.callerName,
    role: action.callerRole,
    avatarUrl: action.callerAvatar,
    designation,
    department,
  });
  incomingData = { ...(action as Record<string, string>) };
  set({ phase: 'incoming', direction: 'incoming', callId, person, autoAccept: answer });
  scheduleIncomingExpiry(expiresAt || undefined);
  navigate({ screen: 'TeamCall' });
  if (getTeamSocket()?.connected) {
    if (answer) {
      accept();
    } else {
      send('call:ringing', { callId });
      ringHere();
    }
  } else if (!answer) {
    ringHere();
  }
};

/** Picks up a notification tap that started (or woke) the app; CallHost calls it when navigation is ready */
export const consumePendingNativeAction = async () => {
  handleNativeAction(await teamCallNative.consumePendingAction());
};

// ---- start-up ----------------------------------------------------------------------------------------

let started = false;

/** Once per app run (CallHost): socket listeners, notification taps, ringing vs. notification on app switch */
export const initCalls = () => {
  if (started) {
    return;
  }
  started = true;
  teamCallNative.configure(API_BASE_URL);
  onTeamSocket(attach);
  teamCallNative.onAction(action => {
    if (action.type === 'action') {
      // A tap while the app runs: the native side also keeps it as pending; take it from there once
      teamCallNative.consumePendingAction().then(pending => handleNativeAction(pending ?? action));
    } else {
      handleNativeAction(action);
    }
  });
  teamCallNative.onAudioRoute(audio => set({ route: audio.route, routes: audio.available }));
  AppState.addEventListener('change', next => {
    if (state.phase === 'incoming' && (next === 'active' || next === 'background')) {
      ringHere();
    }
  });
  // Signed out: no call goes on, no history of the previous person stays
  apiClient.onAuthTokenChange(token => {
    if (!token) {
      if (state.callId && state.phase !== 'ended') {
        send('call:end', { callId: state.callId });
      }
      finish(tr('Call ended'), null, { quiet: true });
      clearCallHistory();
      // Recordings of this person's calls not sent yet are not sent with the next person's login
      clearRecordingQueue().catch(() => {});
    }
  });
};
