import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { NavigationContainer, type InitialState } from '@react-navigation/native';
import { MusicButtonOverlay } from '../features/audio/MusicButtonOverlay';
import { authService } from '../features/auth/services/authService';
import { AuthNavigator } from './AuthNavigator';
import { navigationRef } from './ref';
import { pushNotificationService } from '../services/notifications/pushNotificationService';

/** The screens to open on when the app was started from an alert's "View Details". */
function alertStartState(alertData?: string): InitialState | null {
  if (!alertData) {
    return null;
  }
  try {
    const data = JSON.parse(alertData) as Record<string, string>;
    return data.taskId
      ? { index: 1, routes: [{ name: 'Home' }, { name: 'TaskDetails', params: { taskId: String(data.taskId) } }] }
      : { index: 1, routes: [{ name: 'Home' }, { name: 'Notifications' }] };
  } catch {
    return null;
  }
}

type Props = {
  /** JSON of the alert the app was opened from (MainActivity launch option), if any. */
  alertData?: string;
};

export const RootNavigator: React.FC<Props> = ({ alertData }) => {
  const [routeName, setRouteName] = useState<string | undefined>();
  // The UI starts over (also when Android reopens the app in a JS runtime that is still alive, e.g.
  // from the alert popup): until the splash reaches Home, a tapped alert is left for the splash.
  useState(() => pushNotificationService.setAppReady(false));

  // Opened from "View Details": straight to that task (Home behind it), no splash screens.
  // The saved login is restored first so the task can load; signed out -> the usual splash flow.
  const [alertStart] = useState(() => alertStartState(alertData));
  const [initialState, setInitialState] = useState<InitialState | undefined>();
  const [ready, setReady] = useState(!alertStart);

  useEffect(() => {
    if (!alertStart) {
      return;
    }
    authService
      .restoreSession()
      .then(signedIn => {
        if (signedIn) {
          pushNotificationService.setAppReady(true);
          setInitialState(alertStart);
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, [alertStart]);

  const updateRoute = () => setRouteName(navigationRef.getCurrentRoute()?.name);

  if (!ready) {
    return <View style={{ flex: 1, backgroundColor: '#f8fafc' }} />;
  }

  // In future authenticated phases, an auth state (e.g. from Context, Zustand, or Redux)
  // will conditionally render <MainNavigator /> vs <AuthNavigator />.
  return (
    <NavigationContainer
      ref={navigationRef}
      initialState={initialState}
      onReady={updateRoute}
      onStateChange={updateRoute}
    >
      <AuthNavigator />
      {/* One music button above every screen, so it can be switched on / off from anywhere. */}
      <MusicButtonOverlay routeName={routeName} />
    </NavigationContainer>
  );
};
