import { navigationRef } from '../../navigation/ref';
import type { EvidenceKind } from './data';
import type { UploadedFile } from './uploads';

let pending: ((files: UploadedFile[]) => void) | null = null;

/** Opens the in-app evidence camera and resolves with what the user kept (empty if they backed out). */
export const openEvidenceCamera = (kind: EvidenceKind): Promise<UploadedFile[]> =>
  new Promise(resolve => {
    pending?.([]);
    pending = resolve;
    navigationRef.navigate('EvidenceCamera', { kind });
  });

export const finishEvidenceCamera = (files: UploadedFile[]) => {
  pending?.(files);
  pending = null;
};
