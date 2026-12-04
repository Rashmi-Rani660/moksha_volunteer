import { Linking, NativeModules, Platform } from 'react-native';

export type PdfPage = { uri: string; width: number; height: number };

const native:
  | {
      open(url: string, name: string, mimeType: string | null): Promise<boolean>;
      openWith(url: string, name: string, mimeType: string | null): Promise<boolean>;
      renderPdf(url: string, name: string): Promise<PdfPage[]>;
    }
  | undefined = NativeModules.FileOpener;

/**
 * Opens a shared file (PDF, document) in the phone's own viewer app, like WhatsApp: on Android it is
 * downloaded first and handed over, so the browser does not open its web link.
 */
export const openFileInApp = async (url: string, name: string, mimeType?: string): Promise<void> => {
  if (Platform.OS === 'android' && native) {
    await native.open(url, name, mimeType ?? null);
    return;
  }
  await Linking.openURL(url);
};

/** Like openFileInApp, but the person picks the app ("Open with"). */
export const openFileWith = async (url: string, name: string, mimeType?: string): Promise<void> => {
  if (Platform.OS === 'android' && native) {
    await native.openWith(url, name, mimeType ?? null);
    return;
  }
  await Linking.openURL(url);
};

/** Android only: the PDF's pages as images, to show inside the app. Undefined where not supported. */
export const renderPdfPages = (url: string, name: string): Promise<PdfPage[]> | undefined =>
  Platform.OS === 'android' && native?.renderPdf ? native.renderPdf(url, name) : undefined;
