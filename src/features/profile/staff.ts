import { useSyncExternalStore } from 'react';
import { API_BASE_URL } from '../../services/api/endpoints';

const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

/** What the app knows about the signed-in staff member, filled from the verify-OTP response. */
interface StaffSession {
  /** Backend user id (chat: which messages are mine; My Uploads: which files are mine). */
  id?: string;
  name?: string;
  phone?: string;
  email?: string;
  employeeId?: string;
  department?: string;
  designation?: string;
  avatarUrl?: string;
}

let session: StaffSession | null = null;

// Screens show STAFF while the profile may still be loading from the backend, so they subscribe
// and redraw as soon as the details change.
let version = 0;
const listeners = new Set<() => void>();
const notify = () => {
  version += 1;
  listeners.forEach(listener => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Call at the top of a component that shows STAFF so it updates when the profile arrives. */
export const useStaff = (): number => useSyncExternalStore(subscribe, () => version);

/** A value that may come back as plain text or as an object with a name. */
const asText = (value: unknown): string => {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (value && typeof value === 'object' && typeof (value as { name?: unknown }).name === 'string') {
    return (value as { name: string }).name.trim();
  }
  return '';
};

/** "9876543210" -> "+91 98765 43210". */
const formatPhone = (phone?: string): string => {
  const digits = (phone ?? '').replace(/\D/g, '').slice(-10);
  return digits.length === 10 ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : phone || '-';
};

/** The API may return a relative path for the photo; make it a full address. */
export const toAbsoluteUrl = (url: string): string => {
  if (!url) {
    return '';
  }
  return /^https?:\/\//i.test(url) ? url : `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};

/** Keeps the user returned by the verify-OTP API for the rest of the session. */
export const setStaffFromApi = (user?: Record<string, any> | null): void => {
  session = user
    ? {
        id: asText(user.id ?? user._id),
        name: asText(user.name),
        phone: asText(user.phone),
        email: asText(user.email),
        employeeId: asText(user.employeeId ?? user.sathiId),
        department: asText(user.department),
        designation: asText(user.designation),
        avatarUrl: toAbsoluteUrl(asText(user.avatarUrl)),
      }
    : null;
  notify();
};

export const clearStaff = (): void => {
  session = null;
  notify();
};

/** Backend id of the signed-in user ('' while signed out). */
export const getMyUserId = (): string => session?.id || '';

/** Signed-in staff member shown in the greeting block of the main screens. */
export const STAFF = {
  get avatarUrl() {
    return session?.avatarUrl || '';
  },
  get name() {
    return session?.name || '-';
  },
  get department() {
    return session?.department || '-';
  },
  get phone() {
    return formatPhone(session?.phone);
  },
  get email() {
    return session?.email || '-';
  },
  get sathiId() {
    return session?.employeeId || '-';
  },
  get designation() {
    return session?.designation || '-';
  },
};
