/**
 * @format
 */

import { AppRegistry } from 'react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';

// Register background and quit-state message handler
try {
  const messagingInstance = getMessaging();
  setBackgroundMessageHandler(messagingInstance, async (remoteMessage) => {
    console.log('[PushNotification] Message handled in the background:', remoteMessage?.notification?.title);
  });
} catch (e) {
  console.warn('[PushNotification] Background message handler init error:', e);
}

AppRegistry.registerComponent(appName, () => App);
