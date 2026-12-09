import { useCallback, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { apiClient } from '../../services/api/apiClient';
import { getFamilyCases, onFamilyCasesChange, refreshFamilyCases } from './store';
import { ApiCaseDocument, fetchCaseDocuments, uploadCaseDocument } from './services/caseApiService';

/**
 * Files attached to the volunteer's cases, from `GET /cases/:id/documents`. One list feeds both the
 * Shared Documents and the My Uploads screens; uploads go to `POST /cases/:id/documents`.
 */
let files: ApiCaseDocument[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useCaseFiles = (): ApiCaseDocument[] => useSyncExternalStore(subscribe, () => files);

export const refreshCaseFiles = async (): Promise<void> => {
  if (!apiClient.hasAuthToken()) {
    return;
  }
  const cases = getFamilyCases();
  try {
    const lists = await Promise.all(
      cases.map(item => fetchCaseDocuments(item.id).then(list => list.map(doc => ({ ...doc, caseId: item.id })))),
    );
    files = lists.flat();
    emit();
  } catch {
    // Offline: keep the last list.
  }
};

// Reload when the set of cases changes (login, a newly assigned task), when the app comes back, and on logout.
let lastCaseIds = '';
onFamilyCasesChange(() => {
  const ids = getFamilyCases()
    .map(item => item.id)
    .join(',');
  if (ids !== lastCaseIds) {
    lastCaseIds = ids;
    if (ids) {
      refreshCaseFiles();
    } else {
      files = [];
      emit();
    }
  }
});
AppState.addEventListener('change', state => {
  if (state === 'active') {
    refreshCaseFiles();
  }
});

/** Re-fetches cases and their files each time the screen comes into view. */
export const useRefreshCaseFilesOnFocus = () => {
  useFocusEffect(
    useCallback(() => {
      refreshFamilyCases().then(refreshCaseFiles);
    }, []),
  );
};

const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  txt: 'text/plain',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
};

export interface FileToUpload {
  caseId: string;
  kind: 'document' | 'photo' | 'video';
  name: string;
  uri: string;
  mimeType?: string;
  durationSec?: number;
}

/** Uploads the files to the backend one by one; throws the server's message if one is refused. */
export const uploadCaseFiles = async (list: FileToUpload[]): Promise<void> => {
  for (const item of list) {
    const ext = item.name.split('.').pop()?.toLowerCase() ?? '';
    const type = item.mimeType ?? MIME_BY_EXT[ext] ?? (item.kind === 'photo' ? 'image/jpeg' : item.kind === 'video' ? 'video/mp4' : 'application/pdf');
    const saved = await uploadCaseDocument(item.caseId, { uri: item.uri, name: item.name, type }, item.kind, item.durationSec);
    files = [{ ...saved, caseId: item.caseId }, ...files];
    emit();
  }
};
