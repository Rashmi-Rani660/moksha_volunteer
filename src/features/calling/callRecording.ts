import { getTeamSocket } from '../messages/teamChat';
import { secureStorage } from '../../services/storage/secureStorage';
import { callApi } from './services/callApi';
import { teamCallNative } from './native/teamCallNative';

/**
 * Call recording on this phone: when the server says a connected call is recorded, the phone
 * records its own microphone (TeamCallRecorder.kt; silence while muted) and, after the call, uploads
 * the file; the server mixes both phones' files into the call's recording. Uploads that fail (no
 * internet) wait in a small queue on the phone and go when the app is next online; a file is deleted
 * from the phone once the server has it, or after a week.
 */

const QUEUE_KEY = 'team_call_recording_queue';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

interface Queued {
  callId: string;
  path: string;
  /** When recording started, server time (ms) */
  startedAt: number;
  durationMs: number;
  /** recording = still going (or the app closed during the call); ready = closed, to upload */
  state: 'recording' | 'ready';
  since: number;
}

let current: string | null = null;
let uploading = false;

const readQueue = async (): Promise<Queued[]> => {
  try {
    const list = JSON.parse((await secureStorage.get(QUEUE_KEY)) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};
const writeQueue = (list: Queued[]) => secureStorage.set(QUEUE_KEY, JSON.stringify(list.slice(-20)));

const updateQueue = async (change: (list: Queued[]) => Queued[]) => writeQueue(change(await readQueue()));

/** The server clock minus this phone's (ms), measured over the socket; 0 when it cannot be asked */
const clockOffset = (): Promise<number> =>
  new Promise(resolve => {
    const socket = getTeamSocket();
    if (!socket?.connected) {
      resolve(0);
      return;
    }
    const sent = Date.now();
    socket.timeout(3000).emit('call:clock', {}, (err: unknown, reply: { now?: number }) => {
      const back = Date.now();
      resolve(err || typeof reply?.now !== 'number' ? 0 : reply.now + (back - sent) / 2 - back);
    });
  });

/** The call connected and the server records it: this phone starts recording its microphone */
export const startCallRecording = async (callId: string, muted: boolean): Promise<boolean> => {
  if (current === callId) {
    return true;
  }
  const offset = await clockOffset();
  const info = await teamCallNative.startRecording(callId);
  if (!info) {
    return false;
  }
  current = callId;
  teamCallNative.setRecordingMuted(muted);
  await updateQueue(list => [
    ...list.filter(item => item.callId !== callId),
    { callId, path: info.path, startedAt: info.startedAt + offset, durationMs: 0, state: 'recording', since: Date.now() },
  ]);
  return true;
};

export const setRecordingMuted = (muted: boolean) => {
  if (current) {
    teamCallNative.setRecordingMuted(muted);
  }
};

/** The call is over: close the file and send it */
export const stopCallRecording = async () => {
  if (!current) {
    return;
  }
  const callId = current;
  current = null;
  const info = await teamCallNative.stopRecording();
  await updateQueue(list =>
    list.map(item => (item.callId === callId ? { ...item, state: 'ready', durationMs: info?.durationMs ?? item.durationMs } : item)),
  );
  uploadPendingRecordings().catch(() => {});
};

const statusOf = (error: unknown): number | undefined => {
  const e = error as { status?: number; response?: { status?: number } };
  return e?.status ?? e?.response?.status;
};

/**
 * Sends every closed recording waiting on the phone (also ones left by an app closed mid-call).
 * The server has it / will never take it (call not recorded, already mixed): the file goes.
 */
export const uploadPendingRecordings = async () => {
  if (uploading) {
    return;
  }
  uploading = true;
  try {
    teamCallNative.cleanOldRecordings();
    const list = await readQueue();
    const keep: Queued[] = [];
    for (const item of list) {
      if (item.callId === current) {
        keep.push(item);
        continue;
      }
      if (Date.now() - item.since > MAX_AGE_MS) {
        await teamCallNative.deleteRecording(item.path);
        continue;
      }
      try {
        await callApi.uploadRecording(item.callId, item.path, item.startedAt, item.durationMs);
        await teamCallNative.deleteRecording(item.path);
      } catch (error) {
        const status = statusOf(error);
        // 400 bad file / 404 no such call / 409 recording closed / 413 too large: it will never be taken.
        // Signed out (401 / 403), offline, server busy: try again later.
        if (status === 400 || status === 404 || status === 409 || status === 413) {
          await teamCallNative.deleteRecording(item.path);
        } else {
          keep.push(item); // offline / server busy: next time
        }
      }
    }
    // Recordings started meanwhile were added to the stored queue: keep them too
    const latest = await readQueue();
    const done = new Set(list.map(item => item.callId));
    await writeQueue([...keep, ...latest.filter(item => !done.has(item.callId))]);
  } finally {
    uploading = false;
  }
};

/** Signed out: nothing of this person's calls stays waiting on the phone */
export const clearRecordingQueue = async () => {
  const list = await readQueue();
  await Promise.all(list.filter(item => item.callId !== current).map(item => teamCallNative.deleteRecording(item.path)));
  await secureStorage.remove(QUEUE_KEY);
};
