import { apiClient } from '../../../services/api/apiClient';
import type { TeamPerson } from '../../messages/teamChat';

/**
 * Team call REST API (backend /team-calls): history, one call, who is free to call, and the
 * STUN / TURN servers (TURN credentials are short-lived and come from the server; no secret is in the app).
 */

const BASE = '/team-calls';

/** How the server stores how a call went */
export type ServerCallStatus =
  | 'initiated'
  | 'ringing'
  | 'accepted'
  | 'rejected'
  | 'cancelled'
  | 'missed'
  | 'busy'
  | 'unavailable'
  | 'timeout'
  | 'ended'
  | 'failed';

export type HistoryFilter = 'all' | 'incoming' | 'outgoing' | 'missed' | 'rejected';

export interface ServerCall {
  id: string;
  direction: 'incoming' | 'outgoing';
  status: ServerCallStatus;
  /** An incoming call nobody answered on this phone */
  missed: boolean;
  person: TeamPerson;
  at: number;
  answeredAt: number | null;
  endedAt: number | null;
  durationSec: number;
  endReason: string | null;
  /** The call's recording: being made (pending / processing) or ready to play */
  recording?: CallRecordingInfo | null;
}

export interface CallRecordingInfo {
  status: 'pending' | 'processing' | 'ready';
  durationSec: number | null;
  /** When the server deletes it (ms) */
  expiresAt: number | null;
}

export interface RecordingsPage {
  items: ServerCall[];
  hasMore: boolean;
}

export interface RecordingLink {
  url: string;
  durationSec: number;
  expiresAt: number | null;
}

export interface HistoryPage {
  items: ServerCall[];
  hasMore: boolean;
  counts?: Record<HistoryFilter, number>;
}

export interface IceConfig {
  iceServers: Array<{ urls: string | string[]; username?: string; credential?: string }>;
  ttlSec: number;
  turn: boolean;
}

export const callApi = {
  history: async (filter: HistoryFilter, before?: number, userId?: string): Promise<HistoryPage> => {
    const params = new URLSearchParams({ filter, limit: '30' });
    if (before) {
      params.set('before', String(before));
    }
    if (userId) {
      params.set('userId', userId);
    }
    const res = await apiClient.get<HistoryPage>(`${BASE}?${params.toString()}`);
    return res.data;
  },
  details: async (callId: string): Promise<ServerCall> => (await apiClient.get<ServerCall>(`${BASE}/${callId}`)).data,
  iceServers: async (): Promise<IceConfig> => (await apiClient.get<IceConfig>(`${BASE}/ice-servers`)).data,
  availability: async (ids: string[]): Promise<Array<{ userId: string; online: boolean; busy: boolean }>> =>
    ids.length ? (await apiClient.get<Array<{ userId: string; online: boolean; busy: boolean }>>(`${BASE}/availability?ids=${ids.join(',')}`)).data : [],
  /** Hang-up fallbacks when the socket is down */
  reject: (callId: string) => apiClient.post(`${BASE}/${callId}/reject`, {}),
  /** Calls with a recording, newest first */
  recordings: async (before?: number): Promise<RecordingsPage> => {
    const params = new URLSearchParams({ limit: '30' });
    if (before) {
      params.set('before', String(before));
    }
    return (await apiClient.get<RecordingsPage>(`${BASE}/recordings?${params.toString()}`)).data;
  },
  /** A link to play one recording (the two people on the call only) */
  recordingLink: async (callId: string): Promise<RecordingLink> =>
    (await apiClient.get<RecordingLink>(`${BASE}/${encodeURIComponent(callId)}/recording`)).data,
  /** This phone's recording of its own microphone, after the call */
  uploadRecording: (callId: string, path: string, startedAt: number, durationMs: number) => {
    const form = new FormData();
    form.append('audio', { uri: `file://${path}`, name: `${callId}.aac`, type: 'audio/aac' } as any);
    form.append('startedAt', String(Math.round(startedAt)));
    form.append('durationMs', String(Math.round(durationMs)));
    return apiClient.post(`${BASE}/${encodeURIComponent(callId)}/recording`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 180000,
    });
  },
  end: (callId: string) => apiClient.post(`${BASE}/${callId}/end`, {}),
};
