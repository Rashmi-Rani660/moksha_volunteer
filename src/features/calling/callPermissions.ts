import { Alert, AppState, Platform } from 'react-native';
import { tr } from '../../i18n';
import { secureStorage } from '../../services/storage/secureStorage';
import { pushNotificationService } from '../../services/notifications/pushNotificationService';
import { teamCallNative, type CallPermissions, type CallSetting } from './native/teamCallNative';

/**
 * For a call to ring like a phone call when the app is closed or the phone is locked, Android needs:
 *   notifications  the call notification (and, without it, the app never registers for pushes)
 *   fullScreen     Android 14+: the call screen may open over the lock screen
 *   battery        the phone does not hold the app's pushes back to save battery (Motorola, Xiaomi…)
 * Asks for the first one missing, one at a time, when the app comes to the front. "Not now" waits a day.
 */

const SNOOZE_KEY = 'team_call_permission_snooze_until';
const SNOOZE_MS = 24 * 60 * 60 * 1000;
const ORDER: CallSetting[] = ['notifications', 'fullScreen', 'battery'];

const TEXT: Record<CallSetting, { title: string; message: string }> = {
  notifications: {
    title: 'Turn on notifications for calls',
    message: 'Team calls cannot reach you while notifications are off. Turn them on to get calls when the app is closed.',
  },
  fullScreen: {
    title: 'Show calls on the lock screen',
    message: 'Allow full-screen notifications so an incoming call opens over the lock screen, like a phone call.',
  },
  battery: {
    title: 'Let calls ring in the background',
    message: 'Allow Moksha Sewa to run without battery restrictions, so calls are not delayed or missed while the phone is idle.',
  },
};

let asking = false;
let lastPermissions: CallPermissions | null = null;

const missing = (p: CallPermissions) => ORDER.find(key => !p[key]);

/** Checks and, unless "Not now" was chosen in the last day, asks for the first thing missing */
export const checkCallPermissions = async (): Promise<void> => {
  if (Platform.OS !== 'android' || !teamCallNative.available || asking) {
    return;
  }
  const permissions = await teamCallNative.getCallPermissions();
  // Notifications were just turned on: register this phone for pushes now (calls reach it closed)
  if (lastPermissions && !lastPermissions.notifications && permissions.notifications) {
    pushNotificationService.syncTokenWithBackend().catch(() => {});
  }
  lastPermissions = permissions;
  const need = missing(permissions);
  if (!need) {
    return;
  }
  const snoozedUntil = Number((await secureStorage.get(SNOOZE_KEY)) || 0);
  if (Date.now() < snoozedUntil) {
    return;
  }
  asking = true;
  Alert.alert(
    tr(TEXT[need].title),
    tr(TEXT[need].message),
    [
      {
        text: tr('Not now'),
        style: 'cancel',
        onPress: () => {
          asking = false;
          secureStorage.set(SNOOZE_KEY, String(Date.now() + SNOOZE_MS)).catch(() => {});
        },
      },
      {
        text: tr('Allow'),
        onPress: () => {
          asking = false;
          // Back from Settings, the app comes to the front: the next missing one is asked then
          teamCallNative.openCallSetting(need);
        },
      },
    ],
    { cancelable: false },
  );
};

/** Checks now and every time the app comes back to the front; returns a cleanup */
export const watchCallPermissions = (): (() => void) => {
  checkCallPermissions().catch(() => {});
  const sub = AppState.addEventListener('change', state => {
    if (state === 'active') {
      checkCallPermissions().catch(() => {});
    }
  });
  return () => sub.remove();
};
