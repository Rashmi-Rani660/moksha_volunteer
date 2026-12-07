import './global.css';
import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { BackgroundMusicProvider } from './src/features/audio/BackgroundMusicContext';
import { LanguageProvider } from './src/features/language/LanguageContext';
import { TaskProgressProvider } from './src/features/tasks/progress/store';
import { InAppNotificationBanner } from './src/components/common/InAppNotificationBanner';
import { ChatMessageToast } from './src/components/common/ChatMessageToast';
import { pushNotificationService } from './src/services/notifications/pushNotificationService';

/**
 * Launch options from MainActivity: alertData when the app is opened from an alert's View Details;
 * callAction when it is opened from a team call's notification (Answer / the call screen / a missed call).
 */
function App({ alertData, callAction }: { alertData?: string; callAction?: string }): React.JSX.Element {
  useEffect(() => {
    pushNotificationService.init().catch(() => {});
    pushNotificationService.logTokenForDev();
    return () => {
      pushNotificationService.destroy();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <BackgroundMusicProvider>
          <TaskProgressProvider>
            <RootNavigator alertData={alertData} callAction={callAction} />
            <InAppNotificationBanner />
            <ChatMessageToast />
          </TaskProgressProvider>
        </BackgroundMusicProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

export default App;
