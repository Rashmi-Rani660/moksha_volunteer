import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

export type VoiceClip = { uri: string; name: string; size: number; durationMs: number };

const native:
  | {
      start(): Promise<boolean>;
      stop(): Promise<VoiceClip>;
      cancel(): Promise<boolean>;
      level(): Promise<number>;
    }
  | undefined = NativeModules.VoiceRecorder;

export const voiceSupported = Platform.OS === 'android' && !!native;

/** Asks for the microphone once; true when recording is allowed. */
export const askMicPermission = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') {
    return false;
  }
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  return result === PermissionsAndroid.RESULTS.GRANTED;
};

export const startRecording = () => native!.start();
export const stopRecording = () => native!.stop();
export const cancelRecording = () => native?.cancel() ?? Promise.resolve(true);
export const recordingLevel = () => native?.level() ?? Promise.resolve(0);

/** Voice messages are .m4a/.aac/.mp3/.ogg/.opus files or have an audio type. */
export const isVoiceFile = (file?: { name?: string; mimeType?: string }) =>
  !!file && ((file.mimeType ?? '').startsWith('audio/') || /\.(m4a|aac|mp3|ogg|opus|wav)$/i.test(file.name ?? ''));

/** "voice-12s-…" names carry the length, so it shows before the clip loads. */
export const voiceSeconds = (name?: string) => {
  const match = /voice-(\d+)s/i.exec(name ?? '');
  return match ? Number(match[1]) : 0;
};

export const clock = (seconds: number) => {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};
