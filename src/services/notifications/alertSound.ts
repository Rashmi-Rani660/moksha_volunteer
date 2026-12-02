import { NativeModules, Platform } from 'react-native';

/** Android MokshaAlert / AlertSoundModule: alarm tone, popup permissions, alert hand-off. */
type AlertSoundNative = {
  play: (json: string | null) => void;
  stop: () => void;
  getAlertPermissions: () => Promise<{ overlay: boolean; fullScreen: boolean }>;
  openOverlaySettings: () => void;
  openFullScreenSettings: () => void;
  consumePendingAction: () => Promise<string | null>;
  cancelNotification: (tag: string) => void;
};

const native =
  Platform.OS === 'android' ? (NativeModules.AlertSound as AlertSoundNative | undefined) : undefined;

export const alertSound = {
  /**
   * Bell chime + gentle vibration (also in silent / vibrate mode), repeating until stop(). With an
   * alert it also keeps the alert in the tray and keeps ringing if the app is left before stop().
   */
  play(alert?: { title: string; body?: string; data?: Record<string, any> }): void {
    native?.play(alert ? JSON.stringify({ ...(alert.data ?? {}), title: alert.title, body: alert.body ?? '' }) : null);
  },
  stop(): void {
    native?.stop();
  },
  /** Whether the popup may appear over other apps (overlay) and over the lock screen (fullScreen). */
  async getPermissions(): Promise<{ overlay: boolean; fullScreen: boolean }> {
    if (!native) {
      return { overlay: true, fullScreen: true };
    }
    try {
      return await native.getAlertPermissions();
    } catch {
      return { overlay: true, fullScreen: true };
    }
  },
  openOverlaySettings(): void {
    native?.openOverlaySettings();
  },
  openFullScreenSettings(): void {
    native?.openFullScreenSettings();
  },
  /** Removes a tray notification by its tag, e.g. `chat:<conversationId>` once that chat is read. */
  cancelNotification(tag: string): void {
    native?.cancelNotification?.(tag);
  },
  /** Data of the alert the person tapped "View Details" on while the app was closed (once). */
  async consumePendingAction(): Promise<Record<string, string> | null> {
    if (!native) {
      return null;
    }
    try {
      const json = await native.consumePendingAction();
      return json ? (JSON.parse(json) as Record<string, string>) : null;
    } catch {
      return null;
    }
  },
};
