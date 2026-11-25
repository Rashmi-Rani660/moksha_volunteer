import { useMemo } from 'react';
import { refreshCaseFiles, uploadCaseFiles, useCaseFiles } from './caseFiles';
import { shareCaseDocument } from './services/caseApiService';

export type DocKind = 'document' | 'photo' | 'video';

export interface SharedDoc {
  id: string;
  caseId: string;
  kind: DocKind;
  name: string;
  /** Bytes. */
  size?: number;
  sharedBy: string;
  /** Epoch milliseconds. */
  at: number;
  /** Local or remote file. Demo files have none. */
  uri?: string;
  /** Video length in seconds. */
  durationSec?: number;
  /** Bundled demo thumbnail for photos and videos that have no uri. */
  demoThumb?: 'ghat' | 'ritual';
  /** Document ID, e.g. NOC/26-27/11/001 (older files have none). */
  docNo?: string;
  docKind?: string;
  /** Readable kind, e.g. "Police NOC". */
  docLabel?: string;
}

export const useSharedDocs = (): SharedDoc[] => {
  const list = useCaseFiles();
  return useMemo(
    () =>
      list
        .filter(doc => doc.isShared !== false)
        .map(doc => ({
          id: doc.id,
          caseId: doc.caseId,
          kind: doc.kind,
          name: doc.name,
          size: doc.size,
          // Everything on a case is put there by the Moksha team (this app or the office).
          sharedBy: 'Team',
          at: doc.at,
          uri: doc.uri,
          durationSec: doc.durationSec,
          docNo: doc.docNo,
          docKind: doc.docKind,
          docLabel: doc.docLabel,
        })),
    [list],
  );
};

export const shareDocumentWithFamily = async (caseId: string, docId: string): Promise<void> => {
  await shareCaseDocument(caseId, docId);
  await refreshCaseFiles();
};

/** Uploads the picked files to the case on the backend. Rejects with the server's message on failure. */
export const addSharedDocs = (items: Array<Omit<SharedDoc, 'id' | 'at' | 'sharedBy'>>): Promise<void> =>
  uploadCaseFiles(
    items.map(item => ({
      caseId: item.caseId,
      kind: item.kind,
      name: item.name,
      uri: item.uri ?? '',
      durationSec: item.durationSec,
    })),
  );

export const sizeLabel = (bytes?: number): string => {
  if (!bytes) {
    return '';
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

export const clockLabel = (seconds?: number): string => {
  if (seconds === undefined) {
    return '';
  }
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes < 10 ? '0' : ''}${minutes}:${rest < 10 ? '0' : ''}${rest}`;
};
