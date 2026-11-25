/**
 * Live Stream API Service
 *
 * Network layer for WebRTC live broadcasting & ceremony streaming.
 * Integrates directly with backend live routes mounted at /api/v1/cases/:id/live
 */
import { apiClient } from '../../../services/api/apiClient';
import { ENDPOINTS } from '../../../services/api/endpoints';

// ─── Types ───────────────────────────────────────────────────────────────────

export type ApiLiveStreamStatus = 'IDLE' | 'LIVE' | 'PAUSED' | 'ENDED';

export interface ApiLiveComment {
  id: string;
  name: string;
  role?: string;
  at: number;
  text: string;
}

export interface ApiLiveStreamSession {
  id: string | null;
  caseId: string;
  caseNo: string;
  title: string;
  place: string;
  status: ApiLiveStreamStatus;
  startedAt: number | null;
  endedAt: number | null;
  durationSec: number;
  totalViewers: number;
  uniqueViewers: number;
  likes: number;
  shares: number;
  shareUrl: string;
  webrtcRoomId: string;
  webrtcOffer?: string | null;
  webrtcAnswer?: string | null;
  iceCandidatesCount?: number;
  comments: ApiLiveComment[];
  recordedVideoUrl?: string | null;
}

export interface StartLiveStreamInput {
  streamTitle?: string;
  place?: string;
  webrtcOffer?: string;
}

export interface EndLiveStreamInput {
  durationSec?: number;
  totalViewers?: number;
  uniqueViewers?: number;
  likes?: number;
  shares?: number;
  recordedVideoUrl?: string;
}

// ─── API Methods ─────────────────────────────────────────────────────────────

/**
 * POST /cases/:caseId/live/start
 * Start live broadcast session on backend.
 */
export async function startLiveStream(
  caseId: string,
  input?: StartLiveStreamInput,
): Promise<ApiLiveStreamSession> {
  const response = await apiClient.post<ApiLiveStreamSession>(
    ENDPOINTS.LIVESTREAM.START(caseId),
    {
      streamTitle: input?.streamTitle || 'Cremation Ceremony',
      place: input?.place || '',
      webrtcOffer: input?.webrtcOffer,
    },
  );
  return response.data;
}

/**
 * GET /cases/:caseId/live
 * Fetch live room details, active status, viewers count & comments.
 */
export async function fetchLiveRoom(caseId: string): Promise<ApiLiveStreamSession> {
  const response = await apiClient.get<ApiLiveStreamSession>(
    ENDPOINTS.LIVESTREAM.ROOM(caseId),
  );
  return response.data;
}

/**
 * POST /cases/:caseId/live/comments
 * Post real-time prayer or message during the stream.
 */
export async function postLiveComment(
  caseId: string,
  comment: { name: string; role?: string; text: string },
): Promise<ApiLiveComment> {
  const response = await apiClient.post<ApiLiveComment>(
    ENDPOINTS.LIVESTREAM.COMMENTS(caseId),
    comment,
  );
  return response.data;
}

/**
 * POST /cases/:caseId/live/end
 * End live broadcast & save final audience statistics and recording URL.
 */
export async function endLiveStream(
  caseId: string,
  input?: EndLiveStreamInput,
): Promise<ApiLiveStreamSession> {
  const response = await apiClient.post<ApiLiveStreamSession>(
    ENDPOINTS.LIVESTREAM.END(caseId),
    input || {},
  );
  return response.data;
}

/**
 * POST /cases/:caseId/live/signal
 * WebRTC signaling exchange (SDP answer / ICE candidates).
 */
export async function sendSignaling(
  caseId: string,
  signal: {
    role?: 'broadcaster' | 'viewer';
    webrtcAnswer?: string;
    iceCandidate?: { candidate: string; sdpMid?: string; sdpMLineIndex?: number };
  },
): Promise<ApiLiveStreamSession> {
  const response = await apiClient.post<ApiLiveStreamSession>(
    ENDPOINTS.LIVESTREAM.SIGNAL(caseId),
    signal,
  );
  return response.data;
}
