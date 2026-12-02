import { Platform, PermissionsAndroid } from 'react-native';
import {
  getMessaging,
  requestPermission,
  getToken,
  deleteToken,
  onTokenRefresh,
  onMessage,
  onNotificationOpenedApp,
  getInitialNotification,
  AuthorizationStatus,
  type RemoteMessage,
  type Messaging,
} from '@react-native-firebase/messaging';
import {
  registerDeviceTokenApi,
  unregisterDeviceTokenApi,
  fetchUnreadCount,
  setLocalUnreadCount,
  getCachedUnreadCount,
} from '../../features/notifications/services/notificationApiService';
import { secureStorage } from '../storage/secureStorage';
import { navigationRef } from '../../navigation/ref';
import { inAppNotificationBus } from './inAppNotificationBus';

const FCM_TOKEN_STORAGE_KEY = 'moksha.fcm_token';

class PushNotificationService {
  private currentToken: string | null = null;
  private isInitialized = false;
  private messageUnsubscribe: (() => void) | null = null;
  private tokenRefreshUnsubscribe: (() => void) | null = null;
  private openAppUnsubscribe: (() => void) | null = null;
  /** True once the signed-in app (Home) is on screen, i.e. after the splash has finished. */
  private appReady = false;
  /** A notification was tapped before the app was ready; open the Notifications screen once it is. */
  private pendingNotificationsOpen = false;

  private getMessagingInstance(): Messaging {
    return getMessaging();
  }

  /**
   * Request push notification permissions on iOS & Android 13+ (API 33+)
   */
  async requestUserPermission(): Promise<boolean> {
    try {
      if (Platform.OS === 'android') {
        if (Platform.Version >= 33) {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
          );
          return granted === PermissionsAndroid.RESULTS.GRANTED;
        }
        return true;
      }

      if (Platform.OS === 'ios') {
        const messaging = this.getMessagingInstance();
        const authStatus = await requestPermission(messaging);
        const enabled =
          authStatus === AuthorizationStatus.AUTHORIZED ||
          authStatus === AuthorizationStatus.PROVISIONAL;
        return enabled;
      }

      return false;
    } catch (error) {
      console.warn('[PushNotification] Error requesting permissions:', error);
      return false;
    }
  }

  /** Dev builds only: prints this device's FCM token to the log at app start, without signing in. */
  async logTokenForDev(): Promise<void> {
    if (!__DEV__) {
      return;
    }
    try {
      const token = await getToken(this.getMessagingInstance());
      console.log('[PushNotification] FCM token:', token);
    } catch (error) {
      console.warn('[PushNotification] Could not read FCM token:', error);
    }
  }

  /**
   * Retrieve and sync device FCM token with backend
   */
  async syncTokenWithBackend(): Promise<string | null> {
    try {
      const hasPermission = await this.requestUserPermission();
      if (!hasPermission) {
        console.warn('[PushNotification] Notification permission not granted');
        return null;
      }

      const messaging = this.getMessagingInstance();
      const token = await getToken(messaging);
      if (!token) {
        console.warn('[PushNotification] Failed to get FCM token');
        return null;
      }

      this.currentToken = token;
      if (__DEV__) {
        console.log('[PushNotification] FCM token:', token);
      }
      await secureStorage.set(FCM_TOKEN_STORAGE_KEY, token);

      // Register with backend
      await registerDeviceTokenApi({
        token,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
        deviceModel: `${Platform.OS} ${Platform.Version}`,
        appVersion: '1.0.0',
      });

      console.log('[PushNotification] FCM token registered successfully with backend');
      return token;
    } catch (error) {
      console.warn('[PushNotification] Failed to sync FCM token:', error);
      return null;
    }
  }

  /**
   * Handle navigation when a notification is tapped
   */
  handleNotificationAction(data?: Record<string, any>) {
    if (!data) {
      if (navigationRef.isReady()) {
        navigationRef.navigate('Notifications');
      }
      return;
    }

    if (!navigationRef.isReady()) {
      setTimeout(() => this.handleNotificationAction(data), 500);
      return;
    }

    try {
      if (data.taskId) {
        navigationRef.navigate('TaskDetails', { taskId: String(data.taskId) });
      } else if (data.caseId) {
        navigationRef.navigate('Tasks', { caseId: String(data.caseId) });
      } else {
        navigationRef.navigate('Notifications');
      }
    } catch (e) {
      console.warn('[PushNotification] Navigation error on action:', e);
      navigationRef.navigate('Notifications');
    }
  }

  /** Called by the splash once it has taken a signed-in user to Home (and by logout with false). */
  setAppReady(ready: boolean): void {
    this.appReady = ready;
  }

  /** Whether a notification was tapped while the app was still starting. Reading it clears it. */
  consumePendingNotificationOpen(): boolean {
    const pending = this.pendingNotificationsOpen;
    this.pendingNotificationsOpen = false;
    return pending;
  }

  /**
   * A notification in the tray was tapped (app in background or closed). Show the Notifications
   * screen, where the person taps the item to open its task. While the app is still starting
   * (video splash) nothing is opened yet: the splash does it right after it reaches Home.
   */
  openNotificationsFromTap(): void {
    if (this.appReady && navigationRef.isReady()) {
      navigationRef.navigate('Notifications');
      return;
    }
    this.pendingNotificationsOpen = true;
  }

  /**
   * Initialize notification listeners (foreground, background, token refresh)
   */
  async init(): Promise<void> {
    if (this.isInitialized) return;
    this.isInitialized = true;

    const messaging = this.getMessagingInstance();

    // 1. Sync token
    await this.syncTokenWithBackend();

    // 2. Token refresh listener
    this.tokenRefreshUnsubscribe = onTokenRefresh(messaging, async (newToken: string) => {
      console.log('[PushNotification] FCM Token refreshed:', newToken);
      this.currentToken = newToken;
      await secureStorage.set(FCM_TOKEN_STORAGE_KEY, newToken);
      await registerDeviceTokenApi({
        token: newToken,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
      });
    });

    // 3. Foreground message listener
    this.messageUnsubscribe = onMessage(messaging, async (remoteMessage: RemoteMessage) => {
      console.log('[PushNotification] Foreground notification received:', remoteMessage);

      // Update badge / unread counts
      setLocalUnreadCount(getCachedUnreadCount() + 1);
      fetchUnreadCount().catch(() => {});

      const title = remoteMessage.notification?.title || 'Moksha Sewa Volunteer Update';
      const body = remoteMessage.notification?.body || '';

      // Show the in-app banner (see InAppNotificationBanner)
      inAppNotificationBus.emit({ title, body, data: remoteMessage.data });
    });

    // 4. Notification opened from background
    this.openAppUnsubscribe = onNotificationOpenedApp(messaging, (remoteMessage: RemoteMessage) => {
      console.log('[PushNotification] Notification opened from background:', remoteMessage);
      this.openNotificationsFromTap();
    });

    // 5. Notification opened from quit/killed state
    getInitialNotification(messaging)
      .then((remoteMessage: RemoteMessage | null) => {
        if (remoteMessage) {
          console.log('[PushNotification] Notification opened from quit state:', remoteMessage);
          this.openNotificationsFromTap();
        }
      })
      .catch((err) => {
        console.warn('[PushNotification] Error checking initial notification:', err);
      });
  }

  /**
   * Unregister FCM token on logout
   */
  async unregister(): Promise<void> {
    this.appReady = false;
    this.pendingNotificationsOpen = false;
    try {
      const savedToken = this.currentToken || (await secureStorage.get(FCM_TOKEN_STORAGE_KEY));
      if (savedToken) {
        await unregisterDeviceTokenApi(savedToken);
      }
      const messaging = this.getMessagingInstance();
      await deleteToken(messaging);
      await secureStorage.remove(FCM_TOKEN_STORAGE_KEY);
      this.currentToken = null;
      console.log('[PushNotification] Device token unregistered successfully');
    } catch (error) {
      console.warn('[PushNotification] Error during unregister:', error);
    }
  }

  /**
   * Cleanup listeners
   */
  destroy(): void {
    if (this.messageUnsubscribe) {
      this.messageUnsubscribe();
      this.messageUnsubscribe = null;
    }
    if (this.tokenRefreshUnsubscribe) {
      this.tokenRefreshUnsubscribe();
      this.tokenRefreshUnsubscribe = null;
    }
    if (this.openAppUnsubscribe) {
      this.openAppUnsubscribe();
      this.openAppUnsubscribe = null;
    }
    this.isInitialized = false;
  }
}

export const pushNotificationService = new PushNotificationService();
