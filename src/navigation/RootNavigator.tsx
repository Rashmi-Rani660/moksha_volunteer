import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { MusicButtonOverlay } from '../features/audio/MusicButtonOverlay';
import { AuthNavigator } from './AuthNavigator';
import { navigationRef } from './ref';

export const RootNavigator: React.FC = () => {
  const [routeName, setRouteName] = useState<string | undefined>();

  const updateRoute = () => setRouteName(navigationRef.getCurrentRoute()?.name);

  // In future authenticated phases, an auth state (e.g. from Context, Zustand, or Redux)
  // will conditionally render <MainNavigator /> vs <AuthNavigator />.
  return (
    <NavigationContainer ref={navigationRef} onReady={updateRoute} onStateChange={updateRoute}>
      <AuthNavigator />
      {/* One music button above every screen, so it can be switched on / off from anywhere. */}
      <MusicButtonOverlay routeName={routeName} />
    </NavigationContainer>
  );
};
