import { useMemo } from 'react';
import { useCaseFiles } from './caseFiles';

export type UploadKind = 'photo' | 'video' | 'document';
export type UploadStatus = 'verified' | 'processing';

export interface UploadItem {
  id: string;
  caseId: string;
  kind: UploadKind;
  name: string;
  /** Bytes. */
  size?: number;
  /** Epoch milliseconds. */
  at: number;
  status: UploadStatus;
  /** Local or remote file. Demo files have none. */
  uri?: string;
  /** Video length in seconds. */
  durationSec?: number;
  /** Bundled demo picture for files that have no uri. */
  thumb?: 'ghat' | 'ambulance' | 'sunset' | 'poster';
  isShared?: boolean;
  uploadedBy?: string;
  source?: string;
  taskId?: string;
  taskTitle?: string;
  /** Document ID, e.g. NOC/26-27/11/001 (older files have none). */
  docNo?: string;
  docKind?: string;
  /** Readable kind, e.g. "Police NOC". */
  docLabel?: string;
}

export const useUploads = (): UploadItem[] => {
  const list = useCaseFiles();
  return useMemo(
    () =>
      list.map(doc => ({
        id: doc.id,
        caseId: doc.caseId,
        kind: doc.kind,
        name: doc.name,
        size: doc.size,
        at: doc.at,
        status: doc.status === 'processing' ? ('processing' as const) : ('verified' as const),
        uri: doc.uri,
        durationSec: doc.durationSec,
        isShared: doc.isShared,
        uploadedBy: doc.uploadedBy ? String(doc.uploadedBy) : undefined,
        source: doc.source,
        taskId: doc.taskId,
        taskTitle: doc.taskTitle,
        docNo: doc.docNo,
        docKind: doc.docKind,
        docLabel: doc.docLabel,
      })),
    [list],
  );
};
