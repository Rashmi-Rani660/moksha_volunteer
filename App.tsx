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

/** alertData: launch option from MainActivity when the app is opened from an alert's View Details. */
function App({ alertData }: { alertData?: string }): React.JSX.Element {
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
            <RootNavigator alertData={alertData} />
            <InAppNotificationBanner />
            <ChatMessageToast />
          </TaskProgressProvider>
        </BackgroundMusicProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

export default App;
