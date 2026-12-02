/** A team chat message that arrived while the app is open (shown by ChatMessageToast). */
export interface ChatToast {
  conversationId: string;
  title: string;
  body: string;
}

type Listener = (toast: ChatToast) => void;

const listeners = new Set<Listener>();

export const chatToastBus = {
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  emit(toast: ChatToast): void {
    listeners.forEach(listener => listener(toast));
  },
};
