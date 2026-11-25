/**
 * Tiny publish / subscribe channel between the push service (which receives the message) and the
 * in-app banner component (which shows it while the app is open).
 */
export interface InAppNotification {
  title: string;
  body: string;
  data?: Record<string, any>;
}

type Listener = (notification: InAppNotification) => void;

const listeners = new Set<Listener>();

export const inAppNotificationBus = {
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  emit(notification: InAppNotification): void {
    listeners.forEach(listener => listener(notification));
  },
};
