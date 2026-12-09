/**
 * Volunteer self-service API (backend module: src/modules/volunteer, mounted at /volunteers).
 * Every call needs a signed-in user whose userType is VOLUNTEER.
 */
import { apiClient } from '../../../services/api/apiClient';
import { ENDPOINTS } from '../../../services/api/endpoints';

// ─── Enums (mirrors backend utils/constants.ts) ─────────────────────────────

export const AVAILABILITY_OPTIONS = ['AVAILABLE', 'BUSY', 'UNAVAILABLE'] as const;
export type VolunteerAvailability = (typeof AVAILABILITY_OPTIONS)[number];

export const SCHEDULE_PREFERENCES = ['Weekdays', 'Weekends', 'Evenings', 'Emergency Support', 'Flexible'] as const;
export type SchedulePreference = (typeof SCHEDULE_PREFERENCES)[number];

export const PREFERRED_ROLES = [
  'Field Volunteer',
  'Transport Support',
  'Documentation',
  'Family Coordination',
  'Ritual Assistance',
] as const;
export type PreferredRole = (typeof PREFERRED_ROLES)[number];

export const ASSIGNMENT_DOC_TYPES = [
  'DEATH_CERTIFICATE',
  'ID_PROOF',
  'ADDRESS_PROOF',
  'CREMATION_PROOF',
  'CONSENT_FORM',
  'BILL',
  'OTHER',
] as const;
export type AssignmentDocType = (typeof ASSIGNMENT_DOC_TYPES)[number];

export type AssignmentStatus = 'ASSIGNED' | 'ACCEPTED' | 'DECLINED' | 'COMPLETED' | 'WITHDRAWN';
export type AssignmentRole = 'PRIMARY' | 'SUPPORT' | 'DRIVER';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ApiVolunteerProfile {
  _id: string;
  code?: string;
  name?: string;
  phone?: string;
  email?: string;
  avatarUrl?: string;
  city: string;
  state?: string;
  address?: string;
  pincode?: string;
  skills: string[];
  status: string;
  availability: VolunteerAvailability;
  totalAssignments: number;
  schedulePreference?: SchedulePreference;
  preferredRole?: PreferredRole;
  /** Role the office gave this volunteer (admin "Office Use") — their designation in the app. */
  assignedRole?: string;
}

export interface UpdateVolunteerProfileInput {
  city?: string;
  state?: string;
  address?: string;
  pincode?: string;
  skills?: string[];
  schedulePreference?: SchedulePreference;
  preferredRole?: PreferredRole;
}

export interface ApiAssignmentCase {
  caseId: string;
  status: string;
  city?: string;
  priority?: string;
  scheduledAt?: string;
}

export interface ApiAssignment {
  _id: string;
  caseId: string;
  role: AssignmentRole;
  status: AssignmentStatus;
  note?: string;
  respondedAt?: string;
  completedAt?: string;
  createdAt: string;
  case?: ApiAssignmentCase | null;
}

export interface ApiAssignmentDetail {
  assignment: ApiAssignment;
  case: ApiAssignmentCase;
  pickup: { address?: string; area?: string; city?: string; state?: string; pincode?: string } | null;
  /** The family's contact on the case — the same details staff see on their task. */
  contact: { name?: string; relation?: string; phone?: string; altPhone?: string } | null;
  caseManager: { name?: string; phone?: string } | null;
  timeline: Array<{ event: string; toStatus?: string; note?: string; at: string }>;
  /** Documents and photos this volunteer uploaded on the case, newest first. */
  myDocuments?: Array<{ _id: string; docType: string; docNo?: string; url?: string; fileName?: string; mimeType?: string; isProof?: boolean; createdAt: string }>;
}

// ─── API functions ───────────────────────────────────────────────────────────

/** GET /volunteers/me */
export async function fetchVolunteerProfile(): Promise<ApiVolunteerProfile> {
  const res = await apiClient.get<ApiVolunteerProfile>(ENDPOINTS.VOLUNTEERS.ME);
  return res.data;
}

/** PATCH /volunteers/me */
export async function updateVolunteerProfile(input: UpdateVolunteerProfileInput): Promise<ApiVolunteerProfile> {
  const res = await apiClient.patch<ApiVolunteerProfile>(ENDPOINTS.VOLUNTEERS.ME, input);
  return res.data;
}

/** PATCH /volunteers/me/availability */
export async function updateAvailability(availability: VolunteerAvailability): Promise<ApiVolunteerProfile> {
  const res = await apiClient.patch<ApiVolunteerProfile>(ENDPOINTS.VOLUNTEERS.AVAILABILITY, { availability });
  return res.data;
}

/** PUT /users/me — name / email on the user account. */
export async function updateUserAccount(input: { name?: string; email?: string }): Promise<Record<string, any>> {
  const res = await apiClient.put<Record<string, any>>(ENDPOINTS.USERS.UPDATE_ME, input);
  return res.data;
}

/** GET /volunteers/me/assignments */
export async function fetchMyAssignments(): Promise<ApiAssignment[]> {
  const res = await apiClient.get<ApiAssignment[]>(ENDPOINTS.VOLUNTEERS.ASSIGNMENTS);
  return Array.isArray(res.data) ? res.data : [];
}

/** GET /volunteers/me/assignments/:id */
export async function fetchAssignmentDetail(id: string): Promise<ApiAssignmentDetail> {
  const res = await apiClient.get<ApiAssignmentDetail>(ENDPOINTS.VOLUNTEERS.ASSIGNMENT(id));
  return res.data;
}

/** PATCH /volunteers/me/assignments/:id/respond */
export async function respondToAssignment(id: string, response: 'ACCEPTED' | 'DECLINED'): Promise<ApiAssignment> {
  const res = await apiClient.patch<ApiAssignment>(ENDPOINTS.VOLUNTEERS.ASSIGNMENT_RESPOND(id), { response });
  return res.data;
}

/** POST /volunteers/me/assignments/:id/documents (multipart, field "file"). */
export async function uploadAssignmentDocument(
  id: string,
  file: { uri: string; name: string; type: string },
  docType: AssignmentDocType,
  isProof = false,
): Promise<Record<string, any>> {
  const form = new FormData();
  form.append('file', { uri: file.uri, name: file.name, type: file.type } as any);
  form.append('docType', docType);
  form.append('isProof', String(isProof));
  const res = await apiClient.post<Record<string, any>>(ENDPOINTS.VOLUNTEERS.ASSIGNMENT_DOCUMENTS(id), form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 180000,
  });
  return res.data;
}
