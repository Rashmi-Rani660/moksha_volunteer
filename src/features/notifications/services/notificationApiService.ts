/**
 * Notification API Service
 *
 * All network calls for the Notifications module. Every function maps 1-to-1
 * to a backend endpoint in MOKSHA_MOBILE_NOTIFICATION_API_DOCS.md.
 * Base URL: https://api.mokshasewa.org/api/v1
 */
import React from 'react';
import { apiClient } from '../../../services/api/apiClient';
import { ENDPOINTS } from '../../../services/api/endpoints';

// ─── Types ───────────────────────────────────────────────────────────────────

export type ApiNotificationCategory = 'tasks' | 'messages' | 'system';

export type ApiNotificationType =
  | 'approved'
  | 'resubmitted'
  | 'changes'
  | 'assigned'
  | 'deadline'
  | 'comment'
  | 'completed'
  | 'chat'
  | 'announcement';

export interface ApiNotificationItem {
  id: string;
  type: ApiNotificationType;
  category: ApiNotificationCategory;
  title: string;
  message: string;
  task: string;
  caseId: string;
  location: string;
  badge: string;
  /** Epoch milliseconds */
  at: number;
  unread: boolean;
  /** Readable id (TSK-1234) of the task the notification is about, when there is one. */
  taskRef?: string;
  /** Sender of a chat card, priority / file of an announcement */
  metadata?: Record<string, any>;
}

export interface ApiNotificationCounts {
  all: number;
  tasks: number;
  messages: number;
  system: number;
}

export interface ApiMyNotificationsResult {
  items: ApiNotificationItem[];
  counts: ApiNotificationCounts;
  unreadCount: number;
  page: number;
  totalPages: number;
  total: number;
}

// ─── Reactive Unread Count Listener & Hook ──────────────────────────────────

type UnreadCountListener = (count: number) => void;
const listeners = new Set<UnreadCountListener>();
let cachedUnreadCount = 0;

export function getCachedUnreadCount(): number {
  return cachedUnreadCount;
}

export function subscribeUnreadCount(listener: UnreadCountListener): () => void {
  listeners.add(listener);
  listener(cachedUnreadCount);
  return () => {
    listeners.delete(listener);
  };
}

export function setLocalUnreadCount(count: number) {
  cachedUnreadCount = Math.max(0, count);
  listeners.forEach(fn => fn(cachedUnreadCount));
}

/**
 * React hook to reactively listen to unread notifications count across the app
 * (BottomTabBar, HomeScreen Header Bell, and QuickAction Badges).
 */
export function useUnreadCount(): number {
  const [count, setCount] = React.useState<number>(cachedUnreadCount);

  React.useEffect(() => {
    const unsubscribe = subscribeUnreadCount(setCount);
    fetchUnreadCount().catch(() => {});
    return unsubscribe;
  }, []);

  return count;
}

// ─── API Functions ────────────────────────────────────────────────────────────

/**
 * GET /notifications/my-notifications
 * Fetch the user's notification feed with category tab counts.
 */
export async function fetchMyNotifications(params?: {
  category?: string;
  page?: number;
  limit?: number;
}): Promise<ApiMyNotificationsResult> {
  const query: Record<string, string> = {};
  if (params?.category && params.category !== 'all') {
    query.category = params.category;
  }
  if (params?.page) {
    query.page = String(params.page);
  }
  if (params?.limit) {
    query.limit = String(params.limit);
  }

  const qs = Object.keys(query).length
    ? '?' + new URLSearchParams(query).toString()
    : '';

  const response = await apiClient.get<ApiMyNotificationsResult>(
    `${ENDPOINTS.NOTIFICATIONS.MY_NOTIFICATIONS}${qs}`,
  );
  if (response.data?.unreadCount !== undefined) {
    setLocalUnreadCount(response.data.unreadCount);
  }
  return response.data;
}

/**
 * GET /notifications/unread-count
 * Lightweight endpoint for bottom tab bar badge and home screen bell icon.
 */
export async function fetchUnreadCount(): Promise<number> {
  try {
    const response = await apiClient.get<{ unreadCount: number }>(
      ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT,
    );
    const count = response.data?.unreadCount ?? 0;
    setLocalUnreadCount(count);
    return count;
  } catch {
    return cachedUnreadCount;
  }
}

/**
 * PATCH /notifications/:id/read
 * Mark a single notification as read (called on card tap).
 */
export async function markNotificationRead(
  id: string,
): Promise<{ id: string; unread: boolean }> {
  const response = await apiClient.patch<{ id: string; unread: boolean }>(
    ENDPOINTS.NOTIFICATIONS.MARK_READ(id),
  );
  setLocalUnreadCount(Math.max(0, cachedUnreadCount - 1));
  return response.data;
}

/**
 * PATCH /notifications/mark-all-read
 * Mark all notifications as read.
 */
export async function markAllNotificationsRead(): Promise<{ modifiedCount: number }> {
  const response = await apiClient.patch<{ modifiedCount: number }>(
    ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ,
  );
  setLocalUnreadCount(0);
  return response.data;
}

/**
 * DELETE /notifications/:id
 * Delete / dismiss a notification.
 */
export async function deleteNotification(id: string): Promise<void> {
  await apiClient.delete(ENDPOINTS.NOTIFICATIONS.DELETE(id));
}


/**
 * POST /notifications/device-token
 * Register FCM device token on backend for push notifications.
 */
export async function registerDeviceTokenApi(payload: {
  token: string;
  platform?: 'android' | 'ios' | 'web';
  deviceId?: string;
  deviceModel?: string;
  appVersion?: string;
}): Promise<boolean> {
  try {
    const response = await apiClient.post<{ success: boolean }>(
      ENDPOINTS.NOTIFICATIONS.REGISTER_DEVICE_TOKEN,
      payload,
    );
    return response.data?.success ?? true;
  } catch (error) {
    console.warn('registerDeviceTokenApi failed:', error);
    return false;
  }
}

/**
 * DELETE /notifications/device-token
 * Unregister FCM device token on logout.
 */
export async function unregisterDeviceTokenApi(token?: string): Promise<boolean> {
  try {
    const response = await apiClient.delete<{ success: boolean }>(
      ENDPOINTS.NOTIFICATIONS.UNREGISTER_DEVICE_TOKEN,
      { data: { token } },
    );
    return response.data?.success ?? true;
  } catch (error) {
    console.warn('unregisterDeviceTokenApi failed:', error);
    return false;
  }
}

/**
 * POST /notifications/test-push
 * Send test push notification to verify device token.
 */
export async function sendTestPushNotificationApi(params?: {
  title?: string;
  body?: string;
}): Promise<any> {
  const response = await apiClient.post(
    ENDPOINTS.NOTIFICATIONS.TEST_PUSH,
    params ?? {},
  );
  return response.data;
}
