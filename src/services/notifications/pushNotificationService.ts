import { Alert, AppState, Platform, PermissionsAndroid } from 'react-native';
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
import { chatToastBus } from './chatToastBus';
import { alertSound } from './alertSound';

const FCM_TOKEN_STORAGE_KEY = 'moksha.fcm_token';
const ALERT_PERMISSION_ASKED_KEY = 'moksha.alert_permission_asked';
/**
 * Sent with the device token. From 1.1.0 the backend sends Android data-only alerts that the app
 * shows itself (full-screen popup + alarm tone, android MokshaAlert); keep it at 1.1.0 or above.
 */
const APP_VERSION = '1.1.0';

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
  /** A team chat notification was tapped before the app was ready; the splash opens that chat. */
  private pendingChatId: string | null = null;
  /** An announcement push tapped while the app was starting: its notification id. */
  private pendingNotificationId: string | null = null;
  /** The notification the app was started from (asked once, shared by RootNavigator and init) */
  private launchMessage: Promise<Record<string, string> | null> | null = null;
  /** RootNavigator already opened the launch notification's screen (no splash): init leaves it alone */
  private launchHandled = false;
  /** "View Details" on the native alert while the app was starting; opened by the splash. */
  private pendingAlertData: Record<string, string> | null = null;

  private getMessagingInstance(): Messaging {
    return getMessaging();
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
        appVersion: APP_VERSION,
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
      if (data.type === 'team_chat' && data.conversationId) {
        navigationRef.navigate('Conversation', { conversationId: String(data.conversationId) });
      } else if (data.type === 'announcement') {
        navigationRef.navigate('Notifications', { openId: data.id ? String(data.id) : undefined });
      } else if (data.taskId) {
        navigationRef.navigate('TaskDetails', { taskId: String(data.taskId) });
      } else if (data.caseId || data.category === 'tasks') {
        // New sewa assignment / assignment withdrawn: the volunteer's assignments
        navigationRef.navigate('Assignments');
      } else {
        navigationRef.navigate('Notifications');
      }
    } catch (e) {
      console.warn('[PushNotification] Navigation error on action:', e);
      navigationRef.navigate('Notifications');
    }
  }

  /** The data of the notification whose tap started the app, or null. Asked from Firebase only once. */
  launchNotification(): Promise<Record<string, string> | null> {
    if (!this.launchMessage) {
      this.launchMessage = getInitialNotification(this.getMessagingInstance())
        .then((remoteMessage: RemoteMessage | null) => (remoteMessage?.data as Record<string, string> | undefined) ?? null)
        .catch(err => {
          console.warn('[PushNotification] Error checking initial notification:', err);
          return null;
        });
    }
    return this.launchMessage;
  }

  /** RootNavigator opened the launch notification's screen itself. */
  markLaunchHandled(): void {
    this.launchHandled = true;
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

  /** The chat whose notification was tapped while the app was starting. Reading it clears it. */
  consumePendingChat(): string | null {
    const id = this.pendingChatId;
    this.pendingChatId = null;
    return id;
  }

  /**
   * A notification in the tray was tapped (app in background or closed). A team chat message opens
   * that chat; anything else shows the Notifications screen, where the person taps the item to open
   * its task. While the app is still starting (video splash) nothing is opened yet: the splash does
   * it right after it reaches Home.
   */
  openNotificationsFromTap(data?: Record<string, any>): void {
    if (data?.type === 'team_chat' && data.conversationId) {
      const conversationId = String(data.conversationId);
      if (this.appReady && navigationRef.isReady()) {
        navigationRef.navigate('Conversation', { conversationId });
      } else {
        this.pendingChatId = conversationId;
      }
      return;
    }
    // An announcement opens in full on the Notifications screen
    const openId = data?.type === 'announcement' && data.id ? String(data.id) : undefined;
    if (this.appReady && navigationRef.isReady()) {
      // Straight to what it is about: the announcement, the task, else the Notifications screen
      this.handleNotificationAction(data);
      return;
    }
    this.pendingNotificationsOpen = true;
    this.pendingNotificationId = openId ?? null;
  }

  /** The notification (an announcement) to open while the app was starting. Reading it clears it. */
  consumePendingNotificationId(): string | null {
    const id = this.pendingNotificationId;
    this.pendingNotificationId = null;
    return id;
  }

  /** Opens what the person chose "View Details" on in the native alert popup, if anything. */
  private async openPendingAlert(): Promise<void> {
    const data = await alertSound.consumePendingAction();
    if (!data) {
      return;
    }
    fetchUnreadCount().catch(() => {});
    if (this.appReady && navigationRef.isReady()) {
      this.handleNotificationAction(data);
    } else {
      this.pendingAlertData = data;
    }
  }

  /**
   * For the splash: the alert the person chose "View Details" on before the app was ready, so it
   * can open that task right after Home. Reading it clears it.
   */
  async consumePendingAlert(): Promise<Record<string, string> | null> {
    const data = this.pendingAlertData ?? (await alertSound.consumePendingAction());
    this.pendingAlertData = null;
    return data;
  }

  /**
   * Android: once, ask for "Display over other apps" (popup while another app is open) and, on
   * Android 14+, full-screen alerts (popup over the lock screen). Without them alerts still ring
   * and show as a heads-up notification.
   */
  private async askAlertPermissions(): Promise<void> {
    if (Platform.OS !== 'android') {
      return;
    }
    const { overlay, fullScreen } = await alertSound.getPermissions();
    if (overlay && fullScreen) {
      return;
    }
    if (await secureStorage.get(ALERT_PERMISSION_ASKED_KEY)) {
      return;
    }
    await secureStorage.set(ALERT_PERMISSION_ASKED_KEY, '1');
    Alert.alert(
      'Turn on task alerts',
      'Allow Moksha Sewa to show task alerts as a pop-up, even while you use other apps or the phone is locked.',
      [
        { text: 'Not now', style: 'cancel' },
        {
          text: 'Allow',
          onPress: () => (overlay ? alertSound.openFullScreenSettings() : alertSound.openOverlaySettings()),
        },
      ],
    );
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
        deviceModel: `${Platform.OS} ${Platform.Version}`,
        appVersion: APP_VERSION,
      });
    });

    // 3. Foreground message listener
    this.messageUnsubscribe = onMessage(messaging, async (remoteMessage: RemoteMessage) => {
      console.log('[PushNotification] Foreground notification received:', remoteMessage);

      // Team audio calls: the call screen shows them (socket); the push only rings a phone where the app is not open
      if ((remoteMessage.data as Record<string, string> | undefined)?.team_call === '1') {
        return;
      }

      // Team chat: the chat itself updates live; only a small banner, never the task alert popup.
      if ((remoteMessage.data as Record<string, string> | undefined)?.type === 'team_chat') {
        const chat = remoteMessage.data as Record<string, string>;
        // The chat's card on Notifications is new / updated: the bell's red dot follows
        fetchUnreadCount().catch(() => {});
        chatToastBus.emit({
          conversationId: chat.conversationId,
          title: remoteMessage.notification?.title || chat.title || '',
          body: remoteMessage.notification?.body || chat.body || '',
        });
        return;
      }

      // Update badge / unread counts
      setLocalUnreadCount(getCachedUnreadCount() + 1);
      fetchUnreadCount().catch(() => {});

      // An announcement: only an urgent one rings like a task alert; the others wait on Notifications
      // (an important one also shows as the strip on Home).
      const announcement = remoteMessage.data as Record<string, string> | undefined;
      if (announcement?.type === 'announcement' && announcement.priority !== 'urgent') {
        return;
      }

      // The phone was locked with the app open: the native full-screen alert shows it instead.
      if (Platform.OS === 'android' && AppState.currentState !== 'active') {
        return;
      }

      // Android alerts are data-only (title / body in data); iOS keeps the notification block.
      const data = remoteMessage.data as Record<string, string> | undefined;
      const title = remoteMessage.notification?.title || data?.title || 'Moksha Sewa Volunteer Update';
      const body = remoteMessage.notification?.body || data?.body || '';

      // Show the in-app banner (see InAppNotificationBanner)
      inAppNotificationBus.emit({ title, body, data: remoteMessage.data });
    });

    // 4. Notification opened from background
    this.openAppUnsubscribe = onNotificationOpenedApp(messaging, (remoteMessage: RemoteMessage) => {
      console.log('[PushNotification] Notification opened from background:', remoteMessage);
      this.openNotificationsFromTap(remoteMessage.data);
    });

    // 5. "View Details" on the native alert popup (app was in background or closed)
    this.openPendingAlert();
    AppState.addEventListener('change', state => {
      if (state === 'active') {
        this.openPendingAlert();
      }
    });

    // 6. Let the alert pop up over other apps and the lock screen
    this.askAlertPermissions().catch(() => {});

    // 7. Notification opened from quit/killed state (unless RootNavigator already opened its screen)
    this.launchNotification().then(data => {
      if (data && !this.launchHandled) {
        this.openNotificationsFromTap(data);
      }
    });
  }

  /**
   * Unregister FCM token on logout
   */
  async unregister(): Promise<void> {
    this.appReady = false;
    this.pendingNotificationsOpen = false;
    this.pendingChatId = null;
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
