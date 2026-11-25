import { useCallback, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { apiClient } from '../../services/api/apiClient';
import { formatDate } from '../tasks/data';
import { ContactNotes, FamilyCase, FamilyContact } from './data';
import { ApiFamilyCase, fetchMyCases } from './services/caseApiService';

/**
 * Family Support cases. The cases, families and their phone numbers come from the backend
 * (`GET /cases/mine`: only the cases the signed-in volunteer holds a task for). Contacts the
 * volunteer adds, edits or removes, and the contact notes, are kept on this phone only: the
 * backend has no endpoint for them yet.
 */
const PALETTE = [
  { tint: '#DDE8FA', tintColor: '#1E56A0' },
  { tint: '#FBE3EC', tintColor: '#B83A66' },
  { tint: '#DFF3E6', tintColor: '#1B7F3B' },
  { tint: '#FFF1D6', tintColor: '#B26A00' },
];

const NO_NOTES: ContactNotes = { preferredMode: '', bestTime: '', note: '' };

let remote: FamilyCase[] = [];
let cases: FamilyCase[] = [];
let loaded = false;

// Changes made on this phone, laid over what the backend sent.
const added: Record<string, FamilyContact[]> = {};
const removed = new Set<string>();
const edited: Record<string, Partial<FamilyContact>> = {};
const notes: Record<string, ContactNotes> = {};

const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const rebuild = () => {
  cases = remote.map(item => ({
    ...item,
    contacts: [
      ...item.contacts.filter(contact => !removed.has(contact.id)).map(contact => ({ ...contact, ...edited[contact.id] })),
      ...(added[item.id] ?? []),
    ],
    notes: notes[item.id] ?? item.notes,
  }));
  emit();
};

const toFamilyCase = (api: ApiFamilyCase): FamilyCase => ({
  id: api.id,
  caseNo: api.caseNo,
  family: api.family,
  date: api.dateAt ? formatDate(api.dateAt) : '',
  place: api.place,
  contacts: api.contacts.map((contact, index) => ({ ...contact, ...PALETTE[index % PALETTE.length] })),
  interactions: [],
  notes: NO_NOTES,
});

/** Fetches the volunteer's cases. Keeps what is on screen if the network fails. */
export const refreshFamilyCases = async (): Promise<void> => {
  if (!apiClient.hasAuthToken()) {
    return;
  }
  try {
    remote = (await fetchMyCases()).map(toFamilyCase);
    loaded = true;
    rebuild();
  } catch {
    // Offline: keep the last cases.
  }
};

const reset = () => {
  remote = [];
  loaded = false;
  Object.keys(added).forEach(key => delete added[key]);
  Object.keys(edited).forEach(key => delete edited[key]);
  Object.keys(notes).forEach(key => delete notes[key]);
  removed.clear();
  rebuild();
};

apiClient.onAuthTokenChange(token => (token ? refreshFamilyCases() : reset()));
AppState.addEventListener('change', state => {
  if (state === 'active') {
    refreshFamilyCases();
  }
});
if (apiClient.hasAuthToken()) {
  refreshFamilyCases();
}

/** Current cases outside React (used by the documents store). */
export const getFamilyCases = (): FamilyCase[] => cases;
export const onFamilyCasesChange = (listener: () => void): (() => void) => subscribe(listener);

export const useFamilyCases = (): FamilyCase[] => useSyncExternalStore(subscribe, () => cases);

/** False until the first answer from the backend arrives. */
export const useFamilyCasesLoaded = (): boolean => useSyncExternalStore(subscribe, () => loaded);

/** Re-fetches the cases each time the screen comes into view. */
export const useRefreshFamilyCasesOnFocus = () => {
  useFocusEffect(
    useCallback(() => {
      refreshFamilyCases();
    }, []),
  );
};

export const addContact = (caseId: string, contact: Omit<FamilyContact, 'id' | 'tint' | 'tintColor'>) => {
  const count = (added[caseId]?.length ?? 0) + (remote.find(item => item.id === caseId)?.contacts.length ?? 0);
  added[caseId] = [...(added[caseId] ?? []), { ...contact, id: `local-${Date.now()}`, ...PALETTE[count % PALETTE.length] }];
  rebuild();
};

export const removeContact = (caseId: string, contactId: string) => {
  if (added[caseId]?.some(contact => contact.id === contactId)) {
    added[caseId] = added[caseId].filter(contact => contact.id !== contactId);
  } else {
    removed.add(contactId);
  }
  rebuild();
};

export const updateContact = (
  caseId: string,
  contactId: string,
  changes: Pick<FamilyContact, 'name' | 'relationship' | 'phone' | 'category' | 'mainCoordinator'>,
) => {
  if (added[caseId]?.some(contact => contact.id === contactId)) {
    added[caseId] = added[caseId].map(contact => (contact.id === contactId ? { ...contact, ...changes } : contact));
  } else {
    edited[contactId] = { ...edited[contactId], ...changes };
  }
  rebuild();
};

export const updateNotes = (caseId: string, next: ContactNotes) => {
  notes[caseId] = next;
  rebuild();
};
