import { NativeEventEmitter, NativeModules, Platform } from 'react-native';

/**
 * The Android side of team calls (TeamCallModule.kt): audio routing, ringtone, the incoming / missed /
 * ongoing call notifications and the taps on them. On other platforms every call is a no-op.
 */

export type AudioRoute = 'earpiece' | 'speaker' | 'bluetooth' | 'wired';
export interface AudioRouteState {
  route: AudioRoute;
  available: AudioRoute[];
}

/** A notification tap: Answer, the call screen, a missed call (history), Decline or Hang up */
export interface CallNativeAction {
  type?: 'action' | 'decline' | 'hangup';
  action?: 'open' | 'accept' | 'history';
  callId?: string;
  [key: string]: string | undefined;
}

/** What a call needs to ring on a locked / idle phone (see TeamCallModule.getCallPermissions) */
export interface CallPermissions {
  notifications: boolean;
  fullScreen: boolean;
  battery: boolean;
}
export type CallSetting = keyof CallPermissions;

/** A recording of this phone's microphone (TeamCallRecorder.kt) */
export interface NativeRecording {
  callId: string;
  path: string;
  /** Phone clock, ms */
  startedAt: number;
  durationMs: number;
  bytes: number;
}

type NativeTeamCall = {
  startRecording(callId: string): Promise<NativeRecording | null>;
  stopRecording(): Promise<NativeRecording | null>;
  setRecordingMuted(muted: boolean): void;
  deleteRecording(path: string): Promise<boolean>;
  cleanOldRecordings(): void;
  configure(apiBase: string): void;
  getCallPermissions(): Promise<CallPermissions>;
  setTexts(texts: Record<string, string>): void;
  openCallSetting(which: CallSetting): void;
  consumePendingAction(): Promise<CallNativeAction | null>;
  showOverLockScreen(show: boolean): void;
  showIncoming(data: Record<string, string>): void;
  dismissIncoming(callId: string): void;
  endIncoming(callId: string): void;
  showMissed(callId: string, callerName: string): void;
  startOngoing(callId: string, name: string, connectedAt: number): void;
  stopOngoing(): void;
  isAppVisible(): Promise<boolean>;
  startRinging(): void;
  stopRinging(): void;
  startCallAudio(): Promise<AudioRouteState>;
  setAudioRoute(route: AudioRoute): Promise<AudioRouteState>;
  getAudioRoute(): Promise<AudioRouteState>;
  stopCallAudio(): void;
};

const native: NativeTeamCall | undefined = Platform.OS === 'android' ? NativeModules.TeamCall : undefined;
const emitter = native ? new NativeEventEmitter(NativeModules.TeamCall) : null;

const DEFAULT_ROUTE: AudioRouteState = { route: 'earpiece', available: ['earpiece', 'speaker'] };

export const teamCallNative = {
  available: Boolean(native),
  configure: (apiBase: string) => native?.configure(apiBase),
  consumePendingAction: async () => (native ? native.consumePendingAction() : null),
  showOverLockScreen: (show: boolean) => native?.showOverLockScreen(show),
  getCallPermissions: async (): Promise<CallPermissions> => {
    if (!native) {
      return { notifications: true, fullScreen: true, battery: true };
    }
    try {
      return await native.getCallPermissions();
    } catch {
      return { notifications: true, fullScreen: true, battery: true };
    }
  },
  openCallSetting: (which: CallSetting) => native?.openCallSetting(which),
  startRecording: async (callId: string): Promise<NativeRecording | null> => (native ? native.startRecording(callId).catch(() => null) : null),
  stopRecording: async (): Promise<NativeRecording | null> => (native ? native.stopRecording().catch(() => null) : null),
  setRecordingMuted: (muted: boolean) => native?.setRecordingMuted(muted),
  deleteRecording: async (path: string): Promise<boolean> => (native ? native.deleteRecording(path).catch(() => false) : false),
  cleanOldRecordings: () => native?.cleanOldRecordings(),
  /** Words of the native incoming-call screen and notification, in the app's language */
  setTexts: (texts: Record<string, string>) => native?.setTexts(texts),
  showIncoming: (data: Record<string, string>) => native?.showIncoming(data),
  dismissIncoming: (callId: string) => native?.dismissIncoming(callId),
  endIncoming: (callId: string) => native?.endIncoming(callId),
  showMissed: (callId: string, callerName: string) => native?.showMissed(callId, callerName),
  startOngoing: (callId: string, name: string, connectedAt: number) => native?.startOngoing(callId, name, connectedAt),
  stopOngoing: () => native?.stopOngoing(),
  startRinging: () => native?.startRinging(),
  stopRinging: () => native?.stopRinging(),
  startCallAudio: async (): Promise<AudioRouteState> => (native ? native.startCallAudio() : DEFAULT_ROUTE),
  setAudioRoute: async (route: AudioRoute): Promise<AudioRouteState> => (native ? native.setAudioRoute(route) : DEFAULT_ROUTE),
  stopCallAudio: () => native?.stopCallAudio(),
  onAction: (listener: (action: CallNativeAction) => void) => {
    const sub = emitter?.addListener('TeamCallAction', event => listener(event as unknown as CallNativeAction));
    return () => sub?.remove();
  },
  onAudioRoute: (listener: (state: AudioRouteState) => void) => {
    const sub = emitter?.addListener('TeamCallAudioRoute', event => listener(event as unknown as AudioRouteState));
    return () => sub?.remove();
  },
};
