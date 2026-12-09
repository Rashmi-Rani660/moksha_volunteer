/**
 * Volunteer self-service API (backend module: src/modules/volunteer, mounted at /volunteers).
 * Every call needs a signed-in user whose userType is VOLUNTEER.
 * A volunteer's work comes as case tasks (features/tasks), the same flow as the staff app.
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
