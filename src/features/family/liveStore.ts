import { useSyncExternalStore } from 'react';

export interface LiveComment {
  id: string;
  name: string;
  /** Shown in brackets after the name, e.g. "Family". */
  role?: string;
  at: number;
  text: string;
}

export interface LiveEvent {
  id: string;
  caseId: string;
  title: string;
  place: string;
  startedAt: number;
  durationSec: number;
  totalViewers: number;
  uniqueViewers: number;
  likes: number;
  shares: number;
  comments: LiveComment[];
  /** Local file of the recording, when "Record" was on. */
  recordedUri?: string;
  shareUrl?: string;
  backendId?: string;
  completed: boolean;
}

let lastEvent: LiveEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useLastLiveEvent = (): LiveEvent | null => useSyncExternalStore(subscribe, () => lastEvent);

export const saveLiveEvent = (event: LiveEvent) => {
  lastEvent = event;
  emit();
};

export const markLiveEventCompleted = () => {
  if (lastEvent) {
    lastEvent = { ...lastEvent, completed: true };
    emit();
  }
};

export const formatClock = (totalSeconds: number): string => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const two = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${two(hours)}:${two(minutes)}:${two(seconds)}`;
};
