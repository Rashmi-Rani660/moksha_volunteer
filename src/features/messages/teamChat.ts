import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { io, type Socket } from 'socket.io-client';
import { apiClient } from '../../services/api/apiClient';
import { API_BASE_URL } from '../../services/api/endpoints';
import { alertSound } from '../../services/notifications/alertSound';
import { fetchUnreadCount } from '../notifications/services/notificationApiService';

/**
 * Team chat and shared documents between staff and volunteers (backend /team-chat). Lists come
 * from the REST API; new messages, read ticks, "typing…" and shares arrive live on socket.io.
 */

export type TeamRole = 'staff' | 'volunteer';

export interface TeamPerson {
  id: string;
  name: string;
  phone: string;
  designation: string;
  department: string;
  avatarUrl: string;
  role: TeamRole;
  /** Works on one of my cases (listed first). Only on contacts. */
  onMyCase?: boolean;
}

export type TeamMessageKind = 'text' | 'image' | 'file' | 'location';

export interface TeamMessage {
  id: string;
  conversationId: string;
  senderId: string;
  kind: TeamMessageKind;
  text?: string;
  file?: { url: string; name: string; size?: number; mimeType?: string };
  location?: { title: string; subtitle: string; url: string };
  /** Phones it reached: only the sender = one grey tick; the other person too = two grey ticks. */
  deliveredTo: string[];
  /** Read by the other person = two blue ticks. */
  readBy: string[];
  /** The sender unshared the file of this message. */
  removed: boolean;
  at: number;
  /** Still uploading from this phone (shown at once with a clock, like WhatsApp). */
  pending?: boolean;
}

export interface TeamConversation {
  id: string;
  peer: TeamPerson | null;
  lastMessage: { senderId: string; kind: TeamMessageKind; text?: string } | null;
  lastMessageAt: number | null;
  unread: number;
}

export type ShareKind = 'document' | 'photo' | 'video';

export interface ShareFile {
  url: string;
  name: string;
  kind: ShareKind;
  size?: number;
  mimeType?: string;
  durationSec?: number;
  docNo?: string;
  docKind?: string;
  docLabel?: string;
}

export interface SharedItem {
  id: string;
  source: 'share' | 'chat';
  file: ShareFile;
  documentId?: string;
  caseId?: string;
  caseNo?: string;
  sharedBy: TeamPerson | null;
  sharedWith: TeamPerson | null;
  at: number;
}

/** A file to share: from My Uploads (with its case) or just uploaded on Shared Documents. */
export interface ShareInput extends ShareFile {
  documentId?: string;
  caseId?: string;
  caseNo?: string;
}

const BASE = '/team-chat';

// ---- state -----------------------------------------------------------------------------------

let contacts: TeamPerson[] = [];
let conversations: TeamConversation[] = [];
let messages: Record<string, TeamMessage[]> = {};
let shares: { received: SharedItem[]; sent: SharedItem[] } = { received: [], sent: [] };
/** conversationId -> when the other person last typed (ms). */
let typing: Record<string, number> = {};

export interface Presence {
  online: boolean;
  /** When they were last connected (ms), when offline. */
  lastSeenAt: number | null;
}
/** userId -> online / last seen, for the people whose chat is open. */
let presence: Record<string, Presence> = {};
const watched = new Set<string>();

const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useTeamContacts = (): TeamPerson[] => useSyncExternalStore(subscribe, () => contacts);
export const useTeamConversations = (): TeamConversation[] => useSyncExternalStore(subscribe, () => conversations);
const NO_MESSAGES: TeamMessage[] = [];
export const useTeamMessages = (conversationId?: string): TeamMessage[] =>
  useSyncExternalStore(subscribe, () => (conversationId ? messages[conversationId] ?? NO_MESSAGES : NO_MESSAGES));
export const useShares = (): { received: SharedItem[]; sent: SharedItem[] } => useSyncExternalStore(subscribe, () => shares);
/** True while the other person of this chat is typing. */
export const usePeerTyping = (conversationId?: string): boolean =>
  useSyncExternalStore(subscribe, () => Boolean(conversationId && typing[conversationId] && Date.now() - typing[conversationId] < 4000));

const NO_PRESENCE: Presence = { online: false, lastSeenAt: null };
export const usePresence = (userId?: string): Presence =>
  useSyncExternalStore(subscribe, () => (userId ? presence[userId] ?? NO_PRESENCE : NO_PRESENCE));

const askPresence = (userId: string) => {
  socket?.emit('presence:watch', { userId }, (state: { userId: string; online: boolean; lastSeenAt: number | null }) => {
    presence = { ...presence, [state.userId]: { online: state.online, lastSeenAt: state.lastSeenAt } };
    emit();
  });
};

/** Follows whether this person is online while their chat is open; returns the stop function. */
export const watchPresence = (userId: string): (() => void) => {
  watched.add(userId);
  askPresence(userId);
  return () => {
    watched.delete(userId);
    socket?.emit('presence:unwatch', { userId });
  };
};

// ---- REST ------------------------------------------------------------------------------------

export const refreshContacts = async (): Promise<void> => {
  const res = await apiClient.get<TeamPerson[]>(`${BASE}/contacts`);
  contacts = res.data ?? [];
  emit();
};

export const refreshConversations = async (): Promise<void> => {
  const res = await apiClient.get<TeamConversation[]>(`${BASE}/conversations`);
  conversations = res.data ?? [];
  emit();
};

/** The chat with this person (created on the backend the first time). */
export const openConversationWith = async (userId: string): Promise<TeamConversation> => {
  const res = await apiClient.post<TeamConversation>(`${BASE}/conversations`, { userId });
  return res.data;
};

export const loadMessages = async (conversationId: string): Promise<void> => {
  const res = await apiClient.get<TeamMessage[]>(`${BASE}/conversations/${conversationId}/messages`);
  messages = { ...messages, [conversationId]: res.data ?? [] };
  emit();
};

const addMessage = (message: TeamMessage) => {
  const list = messages[message.conversationId] ?? [];
  if (list.some(item => item.id === message.id)) {
    return;
  }
  messages = { ...messages, [message.conversationId]: [...list, message] };
  emit();
};

export const sendText = async (conversationId: string, text: string): Promise<void> => {
  const res = await apiClient.post<TeamMessage>(`${BASE}/conversations/${conversationId}/messages`, { kind: 'text', text });
  addMessage(res.data);
};

export const sendLocation = async (conversationId: string, location: { title: string; subtitle: string; url: string }): Promise<void> => {
  const res = await apiClient.post<TeamMessage>(`${BASE}/conversations/${conversationId}/messages`, { kind: 'location', location });
  addMessage(res.data);
};

const removeMessage = (conversationId: string, id: string) => {
  const list = messages[conversationId];
  if (list) {
    messages = { ...messages, [conversationId]: list.filter(item => item.id !== id) };
    emit();
  }
};

let localSeq = 0;

/** Files this phone sent: server link -> the phone's own copy, so they show at once (like WhatsApp). */
const localCopies = new Map<string, string>();
export const localCopyOf = (url: string) => localCopies.get(url);

/**
 * A photo, video or file; it also lands in the other person's Shared Documents. It shows in the chat
 * straight away (from the phone's own copy, with a clock) while it uploads.
 */
export const sendFile = async (
  conversationId: string,
  file: { uri: string; name: string; type: string; size?: number },
  senderId: string,
): Promise<void> => {
  const localId = `local-${Date.now()}-${localSeq++}`;
  addMessage({
    id: localId,
    conversationId,
    senderId,
    kind: file.type.startsWith('image/') ? 'image' : 'file',
    file: { url: file.uri, name: file.name, size: file.size, mimeType: file.type },
    deliveredTo: [senderId],
    readBy: [senderId],
    removed: false,
    at: Date.now(),
    pending: true,
  });
  try {
    const form = new FormData();
    form.append('file', { uri: file.uri, name: file.name, type: file.type } as any);
    const res = await apiClient.post<TeamMessage>(`${BASE}/conversations/${conversationId}/messages`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 300000,
    });
    if (res.data.file?.url) {
      localCopies.set(res.data.file.url, file.uri);
    }
    removeMessage(conversationId, localId);
    addMessage(res.data);
  } catch (error) {
    removeMessage(conversationId, localId);
    throw error;
  }
};

export const markRead = async (conversationId: string): Promise<void> => {
  conversations = conversations.map(item => (item.id === conversationId ? { ...item, unread: 0 } : item));
  emit();
  // Read here: the chat's notification leaves the tray, like WhatsApp.
  alertSound.cancelNotification(`chat:${conversationId}`);
  await apiClient.post(`${BASE}/conversations/${conversationId}/read`).catch(() => {});
  // The chat's card on Notifications is read now too: the bell's red dot follows
  fetchUnreadCount().catch(() => {});
};

export const sendTyping = (conversationId: string) => {
  socket?.emit('typing', { conversationId });
};

export const refreshShares = async (): Promise<void> => {
  const [received, sent] = await Promise.all([
    apiClient.get<SharedItem[]>(`${BASE}/shares?box=received`),
    apiClient.get<SharedItem[]>(`${BASE}/shares?box=sent`),
  ]);
  shares = { received: received.data ?? [], sent: sent.data ?? [] };
  emit();
};

/** Uploads a file picked on Shared Documents; returns it ready for shareFiles. */
export const uploadForShare = async (file: { uri: string; name: string; type: string }): Promise<ShareFile> => {
  const form = new FormData();
  form.append('file', { uri: file.uri, name: file.name, type: file.type } as any);
  const res = await apiClient.post<ShareFile>(`${BASE}/uploads`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 180000,
  });
  return res.data;
};

/** Shares files with several people at once. */
export const shareFiles = async (files: ShareInput[], userIds: string[]): Promise<void> => {
  await apiClient.post(`${BASE}/shares`, { files, userIds });
  await refreshShares();
};

export const unshareItems = async (ids: string[]): Promise<void> => {
  await apiClient.post(`${BASE}/shares/unshare`, { ids });
  await refreshShares();
};

// ---- socket ----------------------------------------------------------------------------------

let socket: Socket | null = null;

/** Other features on the same signed-in socket (team audio calls): told of each new socket once. */
type SocketListener = (s: Socket) => void;
const socketListeners = new Set<SocketListener>();
export const onTeamSocket = (listener: SocketListener): (() => void) => {
  socketListeners.add(listener);
  if (socket) {
    listener(socket);
  }
  return () => {
    socketListeners.delete(listener);
  };
};
export const getTeamSocket = (): Socket | null => socket;

const connect = (token: string) => {
  socket?.disconnect();
  socket = io(API_BASE_URL.replace(/\/api\/v1\/?$/, ''), {
    path: '/socket.io',
    transports: ['websocket'],
    auth: { token },
    reconnection: true,
  });
  const created = socket;
  socketListeners.forEach(listener => listener(created));

  socket.on('connect', () => {
    refreshConversations().catch(() => {});
    watched.forEach(askPresence);
  });

  socket.on('presence', (state: { userId: string; online: boolean; lastSeenAt: number | null }) => {
    presence = { ...presence, [state.userId]: { online: state.online, lastSeenAt: state.lastSeenAt } };
    emit();
  });

  socket.on('message:delivered', ({ conversationId, messageIds, userId }: { conversationId: string; messageIds: string[]; userId: string }) => {
    const list = messages[conversationId];
    if (list) {
      const ids = new Set(messageIds);
      messages = {
        ...messages,
        [conversationId]: list.map(m => (ids.has(m.id) && !m.deliveredTo.includes(userId) ? { ...m, deliveredTo: [...m.deliveredTo, userId] } : m)),
      };
      emit();
    }
  });

  socket.on('message:new', ({ conversationId, message }: { conversationId: string; message: TeamMessage }) => {
    addMessage(message);
    if (typing[conversationId]) {
      typing = { ...typing, [conversationId]: 0 };
    }
    refreshConversations().catch(() => {});
  });

  socket.on('conversation:read', ({ conversationId, userId }: { conversationId: string; userId: string }) => {
    const list = messages[conversationId];
    if (list) {
      messages = {
        ...messages,
        [conversationId]: list.map(m =>
          m.senderId !== userId && !m.readBy.includes(userId)
            ? { ...m, readBy: [...m.readBy, userId], deliveredTo: m.deliveredTo.includes(userId) ? m.deliveredTo : [...m.deliveredTo, userId] }
            : m,
        ),
      };
      emit();
    }
  });

  socket.on('message:removed', ({ conversationId, messageId }: { conversationId: string; messageId: string }) => {
    const list = messages[conversationId];
    if (list) {
      messages = { ...messages, [conversationId]: list.map(m => (m.id === messageId ? { ...m, removed: true, file: undefined } : m)) };
      emit();
    }
  });

  socket.on('typing', ({ conversationId }: { conversationId: string }) => {
    typing = { ...typing, [conversationId]: Date.now() };
    emit();
    // Clear the "typing…" line once it gets old.
    setTimeout(emit, 4100);
  });

  const reloadShares = () => refreshShares().catch(() => {});
  socket.on('share:new', reloadShares);
  socket.on('share:removed', reloadShares);
};

const reset = () => {
  socket?.disconnect();
  socket = null;
  contacts = [];
  conversations = [];
  messages = {};
  shares = { received: [], sent: [] };
  typing = {};
  presence = {};
  watched.clear();
  emit();
};

apiClient.onAuthTokenChange(token => (token ? connect(token) : reset()));
const initial = apiClient.getAuthToken();
if (initial) {
  connect(initial);
}

AppState.addEventListener('change', state => {
  if (state === 'active' && apiClient.hasAuthToken()) {
    if (socket && !socket.connected) {
      socket.connect();
    }
    refreshConversations().catch(() => {});
  }
});

/** Some pickers give the name URL-encoded ("%E0%A4..."); show and send it readable. */
export const readableName = (name: string) => {
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
};

/**
 * Cloudinary's second address (served by Akamai, not Cloudflare). Some networks cannot reach
 * res.cloudinary.com at all; the same file then still loads from here.
 */
export const cdnMirror = (url: string) => url.replace('://res.cloudinary.com/', '://res-1.cloudinary.com/');

/** Once the first address failed on this network, the rest of the session goes straight to the mirror. */
let mirrorFirst = false;
export const preferMirror = () => mirrorFirst;
export const switchToMirror = () => {
  mirrorFirst = true;
};
