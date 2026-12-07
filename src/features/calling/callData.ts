import { useSyncExternalStore } from 'react';
import type { TeamPerson } from '../messages/teamChat';
import { callApi, CallRecordingInfo, HistoryFilter, ServerCall } from './services/callApi';

/**
 * Team audio calls: the call history from the backend (GET /team-calls), a page at a time per tab,
 * plus the labels and formatting the call screens share. Nothing here is made up: every call is a
 * record the server saved (see callManager.ts for the calls themselves).
 */

/** Who a call is with: the same shape as a team chat contact */
export type CallPerson = Pick<TeamPerson, 'id' | 'name' | 'role' | 'designation' | 'department' | 'avatarUrl' | 'phone'>;

export type CallDirection = 'incoming' | 'outgoing';
/** How a call ended, as the history shows it */
export type CallStatus = 'completed' | 'missed' | 'declined' | 'cancelled' | 'busy' | 'unavailable' | 'failed';

export interface CallRecord {
  id: string;
  person: CallPerson;
  direction: CallDirection;
  status: CallStatus;
  /** When the call started (epoch ms) */
  at: number;
  /** Talk time in seconds (from the server); 0 when it was not answered */
  durationSec: number;
  /** The call's recording (being made, or ready to play), if it has one */
  recording: CallRecordingInfo | null;
}

/** The server's status → what this person's history shows */
export const toCallRecord = (call: ServerCall): CallRecord => {
  let status: CallStatus;
  switch (call.status) {
    case 'ended':
      status = 'completed';
      break;
    case 'rejected':
      status = 'declined';
      break;
    case 'failed':
      status = 'failed';
      break;
    case 'busy':
      status = call.direction === 'incoming' ? 'missed' : 'busy';
      break;
    case 'unavailable':
      status = call.direction === 'incoming' ? 'missed' : 'unavailable';
      break;
    default:
      // cancelled / missed / timeout: missed for the receiver, not answered for the caller
      status = call.direction === 'incoming' ? 'missed' : 'cancelled';
  }
  return {
    id: call.id,
    person: call.person,
    direction: call.direction,
    status,
    at: call.at,
    durationSec: call.durationSec || 0,
    recording: call.recording ?? null,
  };
};

// ─── History store: one list per tab ────────────────────────────────────────

export type CallFilter = HistoryFilter;

export interface HistoryList {
  items: CallRecord[];
  hasMore: boolean;
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const EMPTY_LIST: HistoryList = { items: [], hasMore: false, loading: false, loaded: false, error: null };
const EMPTY_COUNTS: Record<CallFilter, number> = { all: 0, incoming: 0, outgoing: 0, missed: 0, rejected: 0 };

let lists: Partial<Record<CallFilter, HistoryList>> = {};
let counts: Record<CallFilter, number> = EMPTY_COUNTS;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useCallHistory = (filter: CallFilter): HistoryList => useSyncExternalStore(subscribe, () => lists[filter] ?? EMPTY_LIST);
export const useCallCounts = (): Record<CallFilter, number> => useSyncExternalStore(subscribe, () => counts);

const setList = (filter: CallFilter, patch: Partial<HistoryList>) => {
  lists = { ...lists, [filter]: { ...(lists[filter] ?? EMPTY_LIST), ...patch } };
  emit();
};

const inFlight = new Map<string, Promise<void>>();

/** Loads the first page of a tab again (pull to refresh, after a call). */
export const refreshCallHistory = (filter: CallFilter = 'all'): Promise<void> => {
  const key = `${filter}:first`;
  const running = inFlight.get(key);
  if (running) {
    return running;
  }
  setList(filter, { loading: true, error: null });
  const job = callApi
    .history(filter)
    .then(page => {
      setList(filter, { items: page.items.map(toCallRecord), hasMore: page.hasMore, loading: false, loaded: true, error: null });
      if (page.counts) {
        counts = page.counts;
        emit();
      }
    })
    .catch((e: { message?: string }) => setList(filter, { loading: false, loaded: true, error: e?.message || 'Could not load calls' }))
    .finally(() => inFlight.delete(key));
  inFlight.set(key, job);
  return job;
};

/** The next page of a tab (older calls). */
export const loadMoreCallHistory = (filter: CallFilter): Promise<void> => {
  const list = lists[filter];
  if (!list || !list.hasMore || list.loading || !list.items.length) {
    return Promise.resolve();
  }
  const before = list.items[list.items.length - 1].at;
  setList(filter, { loading: true });
  return callApi
    .history(filter, before)
    .then(page => {
      const current = lists[filter] ?? EMPTY_LIST;
      const seen = new Set(current.items.map(item => item.id));
      setList(filter, {
        items: [...current.items, ...page.items.map(toCallRecord).filter(item => !seen.has(item.id))],
        hasMore: page.hasMore,
        loading: false,
      });
    })
    .catch(() => setList(filter, { loading: false }));
};

/** After a call ends: the tabs already opened show it (others load when opened). */
/** The tab on screen right now (Call History open), else null */
let visibleFilter: CallFilter | null = null;
export const setVisibleHistory = (filter: CallFilter | null) => {
  visibleFilter = filter;
};

/**
 * A call just ended: only the tab on screen loads again. Other tabs load when they are opened (they
 * always do), so nothing is fetched in the background for screens nobody is looking at.
 */
export const refreshLoadedHistory = () => {
  if (visibleFilter) {
    refreshCallHistory(visibleFilter).catch(() => {});
  }
};

/** Signed out: nothing of the previous person stays on the phone's screen. */
export const clearCallHistory = () => {
  lists = {};
  counts = EMPTY_COUNTS;
  emit();
};

/** The calls with one person (Contact screen), newest first. */
export const fetchCallsWith = async (userId: string): Promise<CallRecord[]> => {
  const page = await callApi.history('all', undefined, userId);
  return page.items.slice(0, 10).map(toCallRecord);
};

// ─── Labels and formatting ─────────────────────────────────────────────────

export const CALL_FILTERS: Array<{ key: CallFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'incoming', label: 'Incoming' },
  { key: 'outgoing', label: 'Outgoing' },
  { key: 'missed', label: 'Missed' },
  { key: 'rejected', label: 'Rejected' },
];

export const STATUS_LABEL: Record<CallStatus, string> = {
  completed: 'Completed',
  missed: 'Missed',
  declined: 'Declined',
  cancelled: 'Not answered',
  busy: 'Busy',
  unavailable: 'Unavailable',
  failed: 'Failed',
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
const DAY = 24 * 60 * 60 * 1000;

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

/** "Today" / "Yesterday" / "2 Dec 2026" */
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

/** A chat contact as the person of a call */
export const toCallPerson = (p: CallPerson): CallPerson => ({
  id: p.id,
  name: p.name,
  role: p.role,
  designation: p.designation,
  department: p.department,
  avatarUrl: p.avatarUrl,
  phone: p.phone,
});
