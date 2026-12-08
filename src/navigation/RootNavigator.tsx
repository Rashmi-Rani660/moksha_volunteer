import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { NavigationContainer, type InitialState } from '@react-navigation/native';
import { MusicButtonOverlay } from '../features/audio/MusicButtonOverlay';
import { authService } from '../features/auth/services/authService';
import { AuthNavigator } from './AuthNavigator';
import { navigationRef } from './ref';
import { pushNotificationService } from '../services/notifications/pushNotificationService';
import { CallHost } from '../features/calling/CallHost';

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

/**
 * The screens to open on when a push notification's tap started the app: a chat opens that chat, an
 * announcement opens in full on Notifications, a task update its task; Home is behind each.
 */
function pushStartState(data: Record<string, string>): InitialState {
  if (data.type === 'team_chat' && data.conversationId) {
    return { index: 1, routes: [{ name: 'Home' }, { name: 'Conversation', params: { conversationId: String(data.conversationId) } }] };
  }
  if (data.type === 'announcement') {
    return { index: 1, routes: [{ name: 'Home' }, { name: 'Notifications', params: { openId: data.id ? String(data.id) : undefined } }] };
  }
  if (data.taskId) {
    return { index: 1, routes: [{ name: 'Home' }, { name: 'TaskDetails', params: { taskId: String(data.taskId) } }] };
  }
  if (data.caseId || data.category === 'tasks') {
    return { index: 1, routes: [{ name: 'Home' }, { name: 'Assignments' }] };
  }
  return { index: 1, routes: [{ name: 'Home' }, { name: 'Notifications' }] };
}

/** How long to wait for Firebase to say whether a notification started the app */
const LAUNCH_CHECK_MS = 1500;

/** Opened from a team call's notification: the call screen (or Call History for a missed call), Home behind it. */
function callStartState(callAction?: string): InitialState | null {
  if (callAction === 'open' || callAction === 'accept') {
    return { index: 1, routes: [{ name: 'Home' }, { name: 'TeamCall' }] };
  }
  if (callAction === 'history') {
    return { index: 1, routes: [{ name: 'Home' }, { name: 'TeamCallHistory' }] };
  }
  return null;
}

type Props = {
  /** JSON of the alert the app was opened from (MainActivity launch option), if any. */
  alertData?: string;
  /** The team call notification action the app was opened from (MainActivity launch option), if any. */
  callAction?: string;
};

export const RootNavigator: React.FC<Props> = ({ alertData, callAction }) => {
  const [routeName, setRouteName] = useState<string | undefined>();
  // The UI starts over (also when Android reopens the app in a JS runtime that is still alive, e.g.
  // from the alert popup): until the splash reaches Home, a tapped alert is left for the splash.
  useState(() => pushNotificationService.setAppReady(false));

  // Opened from "View Details": straight to that task (Home behind it), no splash screens.
  // The saved login is restored first so the task can load; signed out -> the usual splash flow.
  const [alertStart] = useState(() => callStartState(callAction) ?? alertStartState(alertData));
  const [initialState, setInitialState] = useState<InitialState | undefined>();
  const [ready, setReady] = useState(false);

  // Opened by tapping a notification (an alert's "View Details", a chat, an announcement or a task
  // update): straight to its screen, no video or splash. Otherwise, and when signed out, the usual flow.
  useEffect(() => {
    let done = false;
    const launch = alertStart
      ? Promise.resolve(alertStart)
      : Promise.race([
          pushNotificationService.launchNotification().then(data => (data ? pushStartState(data) : null)),
          new Promise<null>(resolve => setTimeout(() => resolve(null), LAUNCH_CHECK_MS)),
        ]);
    launch
      .then(async start => {
        if (!start || !(await authService.restoreSession())) {
          return;
        }
        pushNotificationService.setAppReady(true);
        pushNotificationService.markLaunchHandled();
        if (!done) {
          setInitialState(start);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!done) {
          setReady(true);
        }
      });
    return () => {
      done = true;
    };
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
      {/* Team audio calls: opens the call screen for a call coming in or answered from a notification */}
      <CallHost />
      {/* One music button above every screen, so it can be switched on / off from anywhere. */}
      <MusicButtonOverlay routeName={routeName} />
    </NavigationContainer>
  );
};
