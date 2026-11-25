/**
 * Task API Service
 *
 * All network calls for the Tasks module. Every function maps 1-to-1 to a
 * backend endpoint documented in MOKSHA_MOBILE_TASK_API_DOCS.md.
 * Base URL: https://api.mokshasewa.org/api/v1
 */
import { apiClient } from '../../../services/api/apiClient';
import { ENDPOINTS } from '../../../services/api/endpoints';

// ─── Types ───────────────────────────────────────────────────────────────────

export type ApiTaskStatus =
  | 'pending'
  | 'in_progress'
  | 'overdue'
  | 'completed'
  | 'declined';

export interface ApiBodyDetails {
  bodyId: string;
  gender: string;
  approxAge: string;
  handoverBy: string;
}

export interface ApiEvidenceRequirement {
  kind: 'photo' | 'video' | 'document' | 'location';
  title: string;
  min: number;
}

export interface ApiProgressState {
  statuses: Array<'pending' | 'in_progress' | 'completed'>;
  completedAt: Array<number | null>;
  fields: Record<string, string>;
  checks: Record<string, boolean>;
  media: ApiMediaItem[];
  rating: number;
  feedback: string;
  submitted: boolean;
  submittedAt?: number;
  resubmittedAt?: number;
}

export interface ApiMediaItem {
  id: string;
  stepIndex?: number;
  documentSlot?: string;
  kind: 'photo' | 'video' | 'document' | 'location';
  url: string;
  name?: string;
  gpsLocation?: { latitude: number; longitude: number };
  addedAt: number;
}

export interface ApiTask {
  id: string;
  caseId?: string;
  /** Readable case number, e.g. MS-2026-000123. */
  caseNumber?: string;
  title: string;
  description: string;
  longDescription?: string;
  subject?: string;
  sewaId: string;
  location: string;
  kind: 'document' | 'family' | 'logistics' | 'checklist' | 'completion' | 'meeting' | 'cremation';
  status: ApiTaskStatus;
  priority: 'high' | 'medium' | 'low';
  dueAt: number;
  assignedAt?: number;
  bodyDetails: ApiBodyDetails;
  evidence?: ApiEvidenceRequirement[];
  assignedBy?: { name: string; team: string };
  progress?: ApiProgressState;
}

export interface ApiTaskCounts {
  all: number;
  pending: number;
  in_progress: number;
  overdue: number;
  completed: number;
  declined: number;
}

export interface ApiMyTasksResult {
  tasks: ApiTask[];
  counts: ApiTaskCounts;
}

// ─── API Functions ────────────────────────────────────────────────────────────

/**
 * GET /tasks/my-tasks
 * Fetch all tasks assigned to the logged-in volunteer / field staff.
 */
export async function fetchMyTasks(params?: {
  status?: string;
  search?: string;
  sortByDue?: boolean;
}): Promise<ApiMyTasksResult> {
  const query: Record<string, string> = {};
  if (params?.status && params.status !== 'all') {
    query.status = params.status;
  }
  if (params?.search) {
    query.search = params.search;
  }
  if (params?.sortByDue) {
    query.sortByDue = 'true';
  }

  const qs = Object.keys(query).length
    ? '?' + new URLSearchParams(query).toString()
    : '';

  const response = await apiClient.get<ApiMyTasksResult>(
    `${ENDPOINTS.TASKS.MY_TASKS}${qs}`,
  );
  return response.data;
}

/**
 * GET /tasks/:id
 * Fetch full details of a single task.
 */
export async function fetchTaskDetail(taskId: string): Promise<ApiTask> {
  const response = await apiClient.get<ApiTask>(ENDPOINTS.TASKS.DETAIL(taskId));
  return response.data;
}

/**
 * PATCH /tasks/:id/respond
 * Accept or decline a task.
 */
export async function respondToTask(
  taskId: string,
  action: 'ACCEPT' | 'DECLINE',
  reason?: string,
): Promise<ApiTask> {
  const response = await apiClient.patch<ApiTask>(
    ENDPOINTS.TASKS.RESPOND(taskId),
    { action, reason },
  );
  return response.data;
}

/**
 * PATCH /tasks/:id/step
 * Update a step's status, fields, and ritual checklist.
 */
export async function updateTaskStep(
  taskId: string,
  step: number,
  status: 'pending' | 'in_progress' | 'completed',
  fields?: Record<string, string>,
  checks?: Record<string, boolean>,
): Promise<ApiTask> {
  const response = await apiClient.patch<ApiTask>(
    ENDPOINTS.TASKS.UPDATE_STEP(taskId),
    { step, status, fields, checks },
  );
  return response.data;
}

/**
 * POST /tasks/:id/evidence  (JSON variant — GPS location)
 * Register a live GPS location as evidence.
 */
export async function uploadGpsEvidence(
  taskId: string,
  stepIndex: number,
  latitude: number,
  longitude: number,
  name?: string,
): Promise<{ mediaItem: ApiMediaItem; task: ApiTask }> {
  const response = await apiClient.post<{ mediaItem: ApiMediaItem; task: ApiTask }>(
    ENDPOINTS.TASKS.EVIDENCE(taskId),
    { kind: 'location', stepIndex, latitude, longitude, name },
  );
  return response.data;
}

/**
 * POST /tasks/:id/evidence  (multipart — photo / video / document)
 * Upload a binary file as evidence. Uses FormData so axios sends multipart.
 */
export async function uploadFileEvidence(
  taskId: string,
  kind: 'photo' | 'video' | 'document',
  file: { uri: string; name: string; type: string },
  stepIndex?: number,
  documentSlot?: string,
): Promise<{ mediaItem: ApiMediaItem; task: ApiTask }> {
  const form = new FormData();
  form.append('file', {
    uri: file.uri,
    name: file.name,
    type: file.type,
  } as any);
  form.append('kind', kind);
  if (stepIndex !== undefined) {
    form.append('stepIndex', String(stepIndex));
  }
  if (documentSlot) {
    form.append('documentSlot', documentSlot);
  }

  const response = await apiClient.post<{ mediaItem: ApiMediaItem; task: ApiTask }>(
    ENDPOINTS.TASKS.EVIDENCE(taskId),
    form,
    // Photos and videos are big; allow far longer than the 15 s default.
    { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 180000 },
  );
  return response.data;
}

/**
 * DELETE /tasks/:id/evidence/:mediaId
 * Remove one uploaded evidence item.
 */
export async function deleteEvidence(taskId: string, mediaId: string): Promise<ApiTask> {
  const response = await apiClient.delete<ApiTask>(ENDPOINTS.TASKS.EVIDENCE_ITEM(taskId, mediaId));
  return response.data;
}

/**
 * POST /tasks/:id/submit
 * Final closure of task — sends rating, feedback, and remarks.
 */
export async function submitTask(
  taskId: string,
  rating?: number,
  feedback?: string,
  remarks?: string,
): Promise<ApiTask> {
  const response = await apiClient.post<ApiTask>(
    ENDPOINTS.TASKS.SUBMIT(taskId),
    { rating, feedback, remarks },
  );
  return response.data;
}
