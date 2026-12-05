import { useSyncExternalStore } from 'react';
import type { TeamPerson } from '../messages/teamChat';

/**
 * Team audio calling: UI ONLY (5 Dec 2026). No audio, network, WebRTC or backend yet: the call
 * screens run on local state, and the call history is dummy data kept in memory (plus the calls
 * made in this session). When real calling is built, this file is the one to replace with the API.
 */

/** Who a call is with: the same shape as a team chat contact */
export type CallPerson = Pick<TeamPerson, 'id' | 'name' | 'role' | 'designation' | 'department' | 'avatarUrl' | 'phone'>;

export type CallDirection = 'incoming' | 'outgoing';
/** How a call ended, as the history shows it */
export type CallStatus = 'completed' | 'missed' | 'declined' | 'cancelled';

export interface CallRecord {
  id: string;
  person: CallPerson;
  direction: CallDirection;
  status: CallStatus;
  /** When the call started (epoch ms) */
  at: number;
  /** Talk time in seconds; 0 when it was not answered */
  durationSec: number;
}

// ─── Dummy data (UI demonstration) ─────────────────────────────────────────

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const MOCK_PEOPLE: CallPerson[] = [
  { id: 'mock-staff-1', name: 'Amit Sharma', role: 'staff', designation: 'Case Manager', department: 'Operations', avatarUrl: '', phone: '9800000001' },
  { id: 'mock-vol-1', name: 'Priya Verma', role: 'volunteer', designation: 'Volunteer', department: 'Delhi', avatarUrl: '', phone: '9800000002' },
  { id: 'mock-staff-2', name: 'Neha Gupta', role: 'staff', designation: 'Volunteer Coordinator', department: 'Volunteer & Community Outreach', avatarUrl: '', phone: '9800000003' },
  { id: 'mock-vol-2', name: 'Rahul Singh', role: 'volunteer', designation: 'Volunteer', department: 'Varanasi', avatarUrl: '', phone: '9800000004' },
  { id: 'mock-staff-3', name: 'Suresh Yadav', role: 'staff', designation: 'Field Executive', department: 'Operations', avatarUrl: '', phone: '9800000005' },
];

const [amit, priya, neha, rahul, suresh] = MOCK_PEOPLE;
const now = Date.now();

const MOCK_CALLS: CallRecord[] = [
  { id: 'mock-c1', person: priya, direction: 'outgoing', status: 'completed', at: now - 25 * MIN, durationSec: 312 },
  { id: 'mock-c2', person: amit, direction: 'incoming', status: 'completed', at: now - 2 * HOUR, durationSec: 95 },
  { id: 'mock-c3', person: rahul, direction: 'incoming', status: 'missed', at: now - 4 * HOUR, durationSec: 0 },
  { id: 'mock-c4', person: neha, direction: 'outgoing', status: 'cancelled', at: now - DAY - 1 * HOUR, durationSec: 0 },
  { id: 'mock-c5', person: suresh, direction: 'incoming', status: 'completed', at: now - DAY - 3 * HOUR, durationSec: 1265 },
  { id: 'mock-c6', person: priya, direction: 'incoming', status: 'declined', at: now - 3 * DAY, durationSec: 0 },
  { id: 'mock-c7', person: amit, direction: 'outgoing', status: 'completed', at: now - 3 * DAY - 5 * HOUR, durationSec: 48 },
  { id: 'mock-c8', person: rahul, direction: 'incoming', status: 'missed', at: now - 6 * DAY, durationSec: 0 },
];

// ─── In-memory call history (dummy data + calls made in this session) ─────

let calls: CallRecord[] = [...MOCK_CALLS];
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Every call, newest first */
export const useCallHistory = (): CallRecord[] => useSyncExternalStore(subscribe, () => calls);

/** Adds a call the user just finished on the call screen (UI demonstration only) */
export const logCall = (record: Omit<CallRecord, 'id'>) => {
  calls = [{ ...record, id: `local-${record.at}` }, ...calls].sort((a, b) => b.at - a.at);
  listeners.forEach(listener => listener());
};

// ─── Labels and formatting ─────────────────────────────────────────────────

export type CallFilter = 'all' | 'incoming' | 'outgoing' | 'missed';

export const CALL_FILTERS: Array<{ key: CallFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'incoming', label: 'Incoming' },
  { key: 'outgoing', label: 'Outgoing' },
  { key: 'missed', label: 'Missed' },
];

/** Missed = an incoming call nobody answered; incoming / outgoing = the direction */
export const matchesFilter = (call: CallRecord, filter: CallFilter) =>
  filter === 'all' ? true : filter === 'missed' ? call.status === 'missed' : call.direction === filter && call.status !== 'missed';

export const STATUS_LABEL: Record<CallStatus, string> = {
  completed: 'Completed',
  missed: 'Missed',
  declined: 'Declined',
  cancelled: 'Not answered',
};

/** "Incoming Call" / "Outgoing Call" / "Missed Call" */
export const typeLabel = (call: CallRecord) =>
  call.status === 'missed' ? 'Missed Call' : call.direction === 'incoming' ? 'Incoming Call' : 'Outgoing Call';

/** 75 → "01:15", 3725 → "1:02:05": the running timer of a call */
export const clockOf = (totalSec: number) => {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const sec = totalSec % 60;
  const two = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return h > 0 ? `${h}:${two(m)}:${two(sec)}` : `${two(m)}:${two(sec)}`;
};

/** 312 → "5 min 12 sec", 48 → "48 sec", 0 → "" */
export const durationLabel = (totalSec: number, min: string, sec: string) => {
  if (!totalSec) {
    return '';
  }
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return m > 0 ? `${m} ${min}${s ? ` ${s} ${sec}` : ''}` : `${s} ${sec}`;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const timeOf = (at: number) => {
  const date = new Date(at);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${minutes < 10 ? '0' : ''}${minutes} ${hours >= 12 ? 'PM' : 'AM'}`;
};

const dayKey = (at: number) => {
  const date = new Date(at);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
};

export const sameDay = (a: number, b: number) => dayKey(a) === dayKey(b);

/** "Today" / "Yesterday" / "2 Dec 2026" (the first two still to be translated) */
export const dayLabelOf = (at: number) => {
  if (sameDay(at, Date.now())) {
    return 'Today';
  }
  if (sameDay(at, Date.now() - DAY)) {
    return 'Yesterday';
  }
  const date = new Date(at);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
};

/** A demo caller for the "incoming call" preview: someone from the history who is not me */
export const demoCaller = (): CallPerson => MOCK_PEOPLE[Math.floor(Math.random() * MOCK_PEOPLE.length)];
