import { useEffect } from 'react';
import { Alert, Platform, ToastAndroid } from 'react-native';
import { navigationRef } from '../../navigation/ref';
import { apiClient } from '../../services/api/apiClient';
import { useT } from '../../i18n';
import { watchCallPermissions } from './callPermissions';
import { teamCallNative } from './native/teamCallNative';
import { consumePendingNativeAction, initCalls, onCallNavigate, onCallNotice, type CallNavigation } from './callManager';

/** Splash / login screens: a call never opens over them (the person is not in the app yet) */
const PRE_APP_ROUTES = new Set(['VideoSplash', 'Splash', 'LanguageSelect', 'Login', 'OtpVerify']);

const go = (nav: CallNavigation) => {
  if (!navigationRef.isReady() || !apiClient.hasAuthToken()) {
    return false;
  }
  const current = navigationRef.getCurrentRoute()?.name;
  if (current && PRE_APP_ROUTES.has(current)) {
    return false;
  }
  if (current === nav.screen) {
    return true;
  }
  navigationRef.navigate(nav.screen as never);
  return true;
};

/**
 * Team calls for the whole app, inside the NavigationContainer: sets the call manager up once, opens
 * the call screen when a call comes in (or Answer was tapped in a notification), and shows why a
 * call could not be made. Renders nothing.
 */
export const CallHost = () => {
  const { t, language } = useT();

  // The native lock-screen call screen and the call notification speak the app's language
  useEffect(() => {
    teamCallNative.setTexts({
      incoming: t('Incoming Audio Call'),
      accept: t('Accept'),
      decline: t('Decline'),
      appCall: `${t('Moksha Sewa')}  •  ${t('Audio Call')}`,
      staff: t('Staff'),
      volunteer: t('Volunteer'),
      teamMember: t('Team member'),
    });
  }, [t, language]);

  useEffect(() => {
    initCalls();
    let waiting: CallNavigation | null = null;
    let retry: ReturnType<typeof setInterval> | null = null;

    const navigate = (nav: CallNavigation) => {
      if (go(nav)) {
        waiting = null;
        return;
      }
      // Not ready yet (app starting, splash): try again until it is, for a while
      waiting = nav;
      if (!retry) {
        let tries = 0;
        retry = setInterval(() => {
          tries += 1;
          if (!waiting || go(waiting) || tries > 60) {
            waiting = null;
            if (retry) {
              clearInterval(retry);
              retry = null;
            }
          }
        }, 500);
      }
    };

    const offNavigate = onCallNavigate(navigate);
    const offNotice = onCallNotice(({ message }) => {
      if (Platform.OS === 'android') {
        ToastAndroid.show(message, ToastAndroid.LONG);
      } else {
        Alert.alert(message);
      }
    });

    // A notification's Answer / call screen that opened (or woke) the app
    const pickUp = () => {
      if (apiClient.hasAuthToken()) {
        consumePendingNativeAction().catch(() => {});
      }
    };
    pickUp();

    // Signed in: make sure calls can ring on a locked / idle phone (asks once the app has opened)
    let stopPermissions: (() => void) | null = null;
    let permissionTimer: ReturnType<typeof setTimeout> | null = null;
    const watchPermissions = (signedIn: boolean) => {
      if (permissionTimer) {
        clearTimeout(permissionTimer);
        permissionTimer = null;
      }
      if (!signedIn) {
        stopPermissions?.();
        stopPermissions = null;
        return;
      }
      if (!stopPermissions) {
        permissionTimer = setTimeout(() => {
          permissionTimer = null;
          stopPermissions = watchCallPermissions();
        }, 4000);
      }
    };
    watchPermissions(apiClient.hasAuthToken());

    const offAuth = apiClient.onAuthTokenChange(token => {
      watchPermissions(Boolean(token));
      if (token) {
        pickUp();
      }
    });

    return () => {
      offNavigate();
      offNotice();
      offAuth();
      watchPermissions(false);
      if (retry) {
        clearInterval(retry);
      }
    };
  }, []);

  return null;
};
