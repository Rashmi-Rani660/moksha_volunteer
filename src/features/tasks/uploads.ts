import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import type { Asset, ImagePickerResponse } from 'react-native-image-picker';
import { errorCodes, isErrorWithCode, pick, types } from '@react-native-documents/picker';
import type { EvidenceKind } from './data';
import { tr } from '../../i18n';
import { openEvidenceCamera } from './evidenceCamera';

export type UploadSource = 'camera' | 'camera-system' | 'gallery' | 'files' | 'location';

export interface UploadedFile {
  uri: string;
  name: string;
  mimeType?: string;
  /** Size in bytes, when the picker reports it. */
  size?: number;
  kind: EvidenceKind;
}

const CAMERA_ERRORS: Record<string, string> = {
  camera_unavailable: 'The camera is not available on this device.',
  permission: 'Permission was denied. Please allow access and try again.',
};

const fromAsset = (asset: Asset, kind: EvidenceKind): UploadedFile | null => {
  if (!asset.uri) {
    return null;
  }
  return {
    uri: asset.uri,
    name: asset.fileName ?? asset.uri.split('/').pop() ?? 'file',
    mimeType: asset.type,
    size: asset.fileSize,
    kind,
  };
};

const fromPickerResponse = (response: ImagePickerResponse, kind: EvidenceKind): UploadedFile[] => {
  if (response.didCancel) {
    return [];
  }
  if (response.errorCode) {
    throw new Error(
      tr(CAMERA_ERRORS[response.errorCode] ?? response.errorMessage ?? 'Something went wrong.'),
    );
  }
  return (response.assets ?? []).flatMap(asset => fromAsset(asset, kind) ?? []);
};

const captureLocation = async (): Promise<UploadedFile[]> => {
  if (Platform.OS === 'android') {
    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    ]);
    const hasFine =
      granted[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED;
    const hasCoarse =
      granted[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED;
    if (!hasFine && !hasCoarse) {
      throw new Error(tr('Location permission was denied. Please allow it and try again.'));
    }
  }

  // Fast GPS position with fallback to network location to avoid timeouts
  const position = await new Promise<{ latitude: number; longitude: number }>((resolve, reject) => {
    Geolocation.getCurrentPosition(
      ({ coords }) => resolve(coords),
      error => {
        // High accuracy timed out or failed (common indoors/cloudy) -> fallback to network/coarse provider
        Geolocation.getCurrentPosition(
          ({ coords }) => resolve(coords),
          err2 => reject(new Error(err2.message || error.message || tr('Could not get your location. Is GPS on?'))),
          { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 },
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
    );
  });

  let label = `${position.latitude.toFixed(5)}, ${position.longitude.toFixed(5)}`;

  // Reverse geocoding for friendly readable address (timeout 4s)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const geoRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${position.latitude}&lon=${position.longitude}&zoom=18&addressdetails=1`,
      {
        headers: { 'User-Agent': 'MokshaSewaApp/1.0 (contact@mokshasewa.org)' },
        signal: controller.signal,
      },
    );
    clearTimeout(timer);
    if (geoRes.ok) {
      const geoData = await geoRes.json();
      if (geoData?.address) {
        const parts = [
          geoData.address.road || geoData.address.suburb || geoData.address.neighbourhood,
          geoData.address.city || geoData.address.town || geoData.address.village || geoData.address.county,
          geoData.address.state,
        ].filter(Boolean);
        if (parts.length > 0) {
          label = parts.join(', ');
        }
      }
    }
  } catch {
    // Keep coordinates as fallback label
  }

  return [
    {
      uri: `geo:${position.latitude},${position.longitude}?q=${position.latitude},${position.longitude}`,
      name: label,
      kind: 'location',
    },
  ];
};

/**
 * Opens the camera, the gallery, the file browser or the GPS and resolves with what the user
 * added (empty if they backed out). Throws an `Error` with a readable message on failure.
 */
export const pickEvidence = async (
  kind: EvidenceKind,
  source: UploadSource,
  /** Chat: shrink photos (like WhatsApp) so they upload in seconds. */
  options: { compress?: boolean } = {},
): Promise<UploadedFile[]> => {
  const shrink = options.compress && kind !== 'video' ? { maxWidth: 1600, maxHeight: 1600, quality: 0.7 as const } : {};
  if (source === 'location') {
    return captureLocation();
  }

  if (source === 'files') {
    try {
      const files = await pick({
        // PDF only: the server checks the real file type and accepts PDF documents (photos and videos
        // come from the camera / gallery options).
        type: [types.pdf],
        allowMultiSelection: true,
      });
      return files.map(file => ({
        uri: file.uri,
        name: file.name ?? 'document',
        mimeType: file.type ?? undefined,
        size: file.size ?? undefined,
        kind,
      }));
    } catch (error) {
      if (isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED) {
        return [];
      }
      throw error;
    }
  }

  // Documents can also be captured or picked as photos; only video tiles ask for video.
  const mediaType = kind === 'video' ? 'video' : 'photo';

  if (source === 'camera') {
    return openEvidenceCamera(kind);
  }

  if (source === 'camera-system') {
    // CAMERA is declared in the manifest, so Android needs it granted at runtime before the
    // system camera can be opened.
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        throw new Error(tr('Permission was denied. Please allow access and try again.'));
      }
    }
    const response = await launchCamera({
      mediaType,
      quality: 0.8,
      videoQuality: 'medium',
      durationLimit: 30,
      saveToPhotos: false,
      ...shrink,
    });
    return fromPickerResponse(response, kind);
  }

  // selectionLimit 0 lets the user choose as many as they like.
  const response = await launchImageLibrary({
    mediaType,
    selectionLimit: kind === 'video' ? 1 : 0,
    quality: 0.8,
    ...shrink,
  });
  return fromPickerResponse(response, kind);
};
