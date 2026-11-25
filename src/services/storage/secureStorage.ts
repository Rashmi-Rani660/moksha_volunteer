import EncryptedStorage from 'react-native-encrypted-storage';

/**
 * Small key-value store kept on the phone and encrypted with the Android Keystore / iOS Keychain,
 * so the login tokens are not readable by other apps. Every call is safe: a storage problem
 * never crashes the app, it just behaves as if nothing was saved.
 */
export const secureStorage = {
  async get(key: string): Promise<string | null> {
    try {
      return await EncryptedStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      await EncryptedStorage.setItem(key, value);
    } catch {
      // Nothing to do: the user will simply have to log in again next time.
    }
  },
  async remove(key: string): Promise<void> {
    try {
      await EncryptedStorage.removeItem(key);
    } catch {
      // Ignore.
    }
  },
};
