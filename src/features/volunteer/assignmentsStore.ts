import { useCallback, useSyncExternalStore } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { apiClient } from '../../services/api/apiClient';
import { ApiAssignment, fetchMyAssignments } from './services/volunteerApiService';

/**
 * The volunteer's assignments (cases the office put them on, from the Sewa Setu CRM), kept once for
 * Home, the tab bar and the Assignments list. A volunteer's work comes as assignments, not tasks
 * (tasks are for staff only on the backend).
 */

interface State {
  items: ApiAssignment[];
  loaded: boolean;
  loading: boolean;
  error: string;
}

let state: State = { items: [], loaded: false, loading: false, error: '' };
const listeners = new Set<() => void>();
const set = (change: Partial<State>) => {
  state = { ...state, ...change };
  listeners.forEach(listener => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

let inFlight: Promise<void> | null = null;

/** Loads the list again; keeps what is shown when the network fails. */
export const refreshAssignments = (): Promise<void> => {
  if (!apiClient.hasAuthToken()) {
    return Promise.resolve();
  }
  if (inFlight) {
    return inFlight;
  }
  set({ loading: true });
  inFlight = fetchMyAssignments()
    .then(items => set({ items, loaded: true, error: '' }))
    .catch((e: any) => set({ error: e?.message || 'Could not load assignments.' }))
    .finally(() => {
      inFlight = null;
      set({ loading: false });
    });
  return inFlight;
};

/** Signed out: nothing of the last volunteer stays */
export const clearAssignments = () => set({ items: [], loaded: false, loading: false, error: '' });

// Signed out: the next person never sees the last one's assignments
apiClient.onAuthTokenChange(token => {
  if (!token) {
    clearAssignments();
  } else if (!state.loaded) {
    // A screen opened before the login was ready asked for nothing: load now, so it never spins forever
    refreshAssignments();
  }
});

export const useAssignments = (): State => useSyncExternalStore(subscribe, () => state);

/** Reloads every time the screen comes into view (an assignment may have come or been answered). */
export const useRefreshAssignmentsOnFocus = () =>
  useFocusEffect(
    useCallback(() => {
      refreshAssignments();
    }, []),
  );

/** Still to do: new (waiting for an answer) or accepted */
export const isOpenAssignment = (a: ApiAssignment) => a.status === 'ASSIGNED' || a.status === 'ACCEPTED';

const timeOf = (a: ApiAssignment) => {
  const at = new Date(a.case?.scheduledAt ?? a.createdAt).getTime();
  return Number.isNaN(at) ? Number.MAX_SAFE_INTEGER : at;
};

/** Open assignments, the ones waiting for an answer first, then the soonest */
export const openAssignments = (items: ApiAssignment[]) =>
  items
    .filter(isOpenAssignment)
    .sort((a, b) => (a.status === b.status ? timeOf(a) - timeOf(b) : a.status === 'ASSIGNED' ? -1 : 1));
