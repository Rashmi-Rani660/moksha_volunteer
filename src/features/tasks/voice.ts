import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  EmitterSubscription,
  NativeEventEmitter,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import { useLanguage } from '../language/LanguageContext';
import { useT } from '../../i18n';

/** Android speech recognizer (see SpeechModule.kt); not available on iOS yet. */
const SpeechToText = NativeModules.SpeechToText as
  | {
      start: (locale: string) => Promise<void>;
      stop: () => void;
      destroy: () => void;
    }
  | undefined;

const LOCALE = { hi: 'hi-IN', en: 'en-IN' } as const;

const joinText = (base: string, spoken: string) =>
  base && spoken ? `${base} ${spoken}` : base || spoken;

/**
 * Speak-to-type for a text box: `toggle` starts or stops listening, and what is said is added
 * after the text already in the box, in the language chosen in the app.
 */
export const useVoiceInput = (
  value: string,
  onChange: (value: string) => void,
  maxLength = 500,
) => {
  const { language } = useLanguage();
  const { t } = useT();
  const [listening, setListening] = useState(false);
  const base = useRef('');
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const subscriptions = useRef<EmitterSubscription[]>([]);

  const detach = useCallback(() => {
    subscriptions.current.forEach(subscription => subscription.remove());
    subscriptions.current = [];
  }, []);

  const stop = useCallback(() => {
    setListening(false);
    detach();
    SpeechToText?.stop();
  }, [detach]);

  const unavailable = useCallback(() => {
    detach();
    setListening(false);
    Alert.alert(
      t('Voice typing is not available'),
      t('Please check that speech recognition is available on this phone.'),
    );
  }, [detach, t]);

  const start = useCallback(async () => {
    if (!SpeechToText) {
      unavailable();
      return;
    }
    if (Platform.OS === 'android') {
      const permission = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
      const granted =
        (await PermissionsAndroid.check(permission)) ||
        (await PermissionsAndroid.request(permission)) === PermissionsAndroid.RESULTS.GRANTED;
      if (!granted) {
        Alert.alert(
          t('Microphone permission needed'),
          t('Please allow microphone access to type by voice.'),
        );
        return;
      }
    }
    base.current = value.trim();
    detach();
    const emitter = new NativeEventEmitter(NativeModules.SpeechToText);
    subscriptions.current = [
      emitter.addListener('onSpeechResults', (event: unknown) => {
        onChangeRef.current(
          joinText(base.current, (event as { text: string }).text).slice(
            0,
            maxLength,
          ),
        );
      }),
      emitter.addListener('onSpeechEnd', () => {
        setListening(false);
        detach();
      }),
      // Silence or nothing heard (6, 7) just ends the session, and 5 / 11 only mean the previous
      // session was closed; anything else is a real failure.
      emitter.addListener('onSpeechError', (event: unknown) => {
        const { code } = event as { code: number };
        if (code === 5 || code === 11) {
          return;
        }
        if (code === 6 || code === 7) {
          setListening(false);
          detach();
        } else {
          unavailable();
        }
      }),
    ];
    // Show the mic as active straight away; it is switched off again if starting fails.
    setListening(true);
    try {
      await SpeechToText.start(LOCALE[language]);
    } catch (error) {
      setListening(false);
      if ((error as { code?: string }).code === 'downloading') {
        detach();
        Alert.alert(
          t('Downloading language'),
          t(
            'The speech language is being downloaded. Please try the mic again in a minute.',
          ),
        );
        return;
      }
      unavailable();
    }
  }, [detach, language, maxLength, t, unavailable, value]);

  // Stop listening when the box goes away.
  useEffect(
    () => () => {
      detach();
      SpeechToText?.destroy();
    },
    [detach],
  );

  return { listening, toggle: () => (listening ? stop() : start()) };
};
