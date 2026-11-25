import { useSyncExternalStore } from 'react';

export type CallType = 'outgoing' | 'incoming' | 'missed';

export interface CallLog {
  id: string;
  caseId: string;
  contactId: string;
  /** Kept so the row still reads well if the contact is removed later. */
  name: string;
  type: CallType;
  /** Seconds; absent for missed calls and for calls whose length is not known. */
  durationSec?: number;
  /** Epoch milliseconds. */
  at: number;
}

/** Calls placed from this phone, kept on it. */
let calls: CallLog[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useCallLogs = (): CallLog[] => useSyncExternalStore(subscribe, () => calls);

/** Records a call placed from the app. The length is unknown (the dialer handles the call). */
export const logOutgoingCall = (caseId: string, contactId: string, name: string) => {
  calls = [{ id: `k${Date.now()}`, caseId, contactId, name, type: 'outgoing', at: Date.now() }, ...calls];
  emit();
};

export const formatDuration = (seconds: number | undefined, minLabel: string, secLabel: string): string => {
  if (seconds === undefined) {
    return '';
  }
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  const two = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${two(minutes)} ${minLabel} ${two(rest)} ${secLabel}`;
};
