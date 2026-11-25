import { useSyncExternalStore } from 'react';

export type ChatKind = 'text' | 'location' | 'file' | 'image';

export interface ChatMessage {
  id: string;
  /** 'family' = incoming from the family contact, 'me' = sent by the staff member. */
  from: 'family' | 'me';
  /** Epoch milliseconds. */
  at: number;
  kind: ChatKind;
  text?: string;
  location?: { title: string; subtitle: string; url: string };
  file?: { name: string; size?: number; uri?: string };
  image?: string;
}

/** Conversations typed on this phone. There is no messaging backend yet, so they stay on the phone. */
let chats: Record<string, ChatMessage[]> = {};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const EMPTY: ChatMessage[] = [];

/** Every conversation, keyed by contact id. */
export const useConversations = (): Record<string, ChatMessage[]> => useSyncExternalStore(subscribe, () => chats);

export const useChat = (contactId: string): ChatMessage[] =>
  useSyncExternalStore(subscribe, () => chats[contactId] ?? EMPTY);

export const sendMessage = (contactId: string, message: Omit<ChatMessage, 'id' | 'at' | 'from'>) => {
  const next: ChatMessage = { ...message, id: `m${Date.now()}${Math.random().toString(36).slice(2, 6)}`, at: Date.now(), from: 'me' };
  chats = { ...chats, [contactId]: [...(chats[contactId] ?? EMPTY), next] };
  emit();
};

export const clearChat = (contactId: string) => {
  chats = { ...chats, [contactId]: EMPTY };
  emit();
};
