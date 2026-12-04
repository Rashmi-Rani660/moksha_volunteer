import React, { useCallback, useEffect, useRef } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NavigationProp } from '../../../navigation/types';
import { images } from '../../../assets';
import {
  BrandLockup,
  NavyPill,
  RespectIcon,
  ScenicBackground,
  ServiceIcon,
  SupportIcon,
} from '../../../components/brand';
import { typography } from '../../../theme/typography';
import { SplashLoader } from '../components/SplashLoader';
import { useBackgroundMusic } from '../../audio/BackgroundMusicContext';
import { authService } from '../services/authService';
import { pushNotificationService } from '../../../services/notifications/pushNotificationService';

/** How long the progress bar takes to fill. */
const SPLASH_DURATION_MS = 6000;

interface Highlight {
  hindi: string;
  english: string;
  Icon: React.ComponentType<{ width: number; height: number }>;
  iconWidth: number;
  iconHeight: number;
}

const HIGHLIGHTS: Highlight[] = [
  { hindi: 'सेवा', english: 'Service', Icon: ServiceIcon, iconWidth: 33, iconHeight: 29 },
  { hindi: 'सम्मान', english: 'Respect', Icon: RespectIcon, iconWidth: 36, iconHeight: 26 },
  { hindi: 'सहयोग', english: 'Support', Icon: SupportIcon, iconWidth: 27, iconHeight: 31 },
];

export const SplashScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'Splash'>>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const scale = Math.min(Math.max(width / 390, 0.88), 1.15);

  const { start: startMusic } = useBackgroundMusic();

  // The background music begins with this screen, right after the intro video.
  useEffect(() => {
    startMusic();
  }, [startMusic]);

  // Checked while the splash plays: is the staff member still signed in on this phone?
  const session = useRef<Promise<boolean>>(authService.restoreSession()).current;
  const left = useRef(false);

  /** Signed in -> straight to Home; otherwise the language and login screens. */
  const goNext = useCallback(async () => {
    if (left.current) {
      return;
    }
    left.current = true;
    const signedIn = await session;
    // A push notification tapped while the app was starting: land on Notifications, above Home.
    const openNotifications = pushNotificationService.consumePendingNotificationOpen();
    // An announcement push: that announcement opens in full there
    const openId = pushNotificationService.consumePendingNotificationId() ?? undefined;
    // "View Details" on the alert popup while the app was closed: open that task, above Home.
    const alert = await pushNotificationService.consumePendingAlert();
    // A team chat notification tapped while the app was closed: open that chat, above Home.
    const chatId = pushNotificationService.consumePendingChat();
    if (signedIn) {
      pushNotificationService.setAppReady(true);
      if (chatId) {
        navigation.reset({
          index: 1,
          routes: [{ name: 'Home' }, { name: 'Conversation', params: { conversationId: chatId } }],
        });
        return;
      }
      if (alert?.taskId) {
        navigation.reset({
          index: 1,
          routes: [{ name: 'Home' }, { name: 'TaskDetails', params: { taskId: String(alert.taskId) } }],
        });
        return;
      }
      navigation.reset(
        openNotifications || alert
          ? { index: 1, routes: [{ name: 'Home' }, { name: 'Notifications', params: { openId } }] }
          : { index: 0, routes: [{ name: 'Home' }] },
      );
      return;
    }
    navigation.reset({ index: 0, routes: [{ name: 'LanguageSelect' }] });
  }, [navigation, session]);

  const progress = useRef(new Animated.Value(0)).current;
  const reveal = useRef(new Animated.Value(0)).current;

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('VideoSplash');
    }
    return true;
  }, [navigation]);

  // Hardware BackHandler for Android
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
      return () => sub.remove();
    }, [handleBack])
  );

  useEffect(() => {
    const intro = Animated.timing(reveal, {
      toValue: 1,
      duration: 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    const load = Animated.timing(progress, {
      toValue: 1,
      duration: SPLASH_DURATION_MS,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: false,
    });

    intro.start();
    load.start(({ finished }) => {
      if (finished) {
        goNext();
      }
    });

    return () => {
      intro.stop();
      load.stop();
    };
  }, [goNext, progress, reveal]);

  const handlePressToContinue = () => {
    goNext();
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <ScenicBackground variant="splash" />

      {/* Interactive area allowing instant transition on tap */}
      <Pressable
        onPress={handlePressToContinue}
        style={StyleSheet.absoluteFill}
        accessibilityRole="button"
        accessibilityLabel="Moksha Sewa Volunteer Splash Screen"
      >
        <Animated.View
          style={[
            styles.content,
            {
              paddingTop: Math.max(Math.round(width * 0.205), insets.top + 20),
              opacity: reveal,
              transform: [
                { translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
              ],
            },
          ]}
        >
          {/* Logo, Trust Initiative, Lotus Divider, and Journey Taglines */}
          <BrandLockup
            logoWidth={187}
            showGlow={false}
            metrics={{
              trustSize: 11.5,
              trustGap: -4,
              dividerWidth: 152,
              dividerGapTop: 1,
              dividerGapBottom: 2,
              taglineSize: 17.7,
              englishSize: 12.3,
              englishGap: -4,
            }}
          />

          {/* Highlights Row: सेवा | सम्मान | सहयोग */}
          <View
            style={[
              styles.highlights,
              {
                width: Math.round(275 * scale),
                marginTop: 21 * scale,
              },
            ]}
          >
            {HIGHLIGHTS.map((item, index) => (
              <React.Fragment key={item.english}>
                {index > 0 && <View style={styles.highlightDivider} />}
                <View style={styles.highlight}>
                  <View style={styles.highlightIcon}>
                    <item.Icon
                      width={Math.round(item.iconWidth * scale)}
                      height={Math.round(item.iconHeight * scale)}
                    />
                  </View>
                  <Text
                    allowFontScaling={false}
                    style={[styles.highlightHindi, { fontSize: Math.round(14 * scale) }]}
                  >
                    {item.hindi}
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={[styles.highlightEnglish, { fontSize: Math.round(11.6 * scale) }]}
                  >
                    {item.english}
                  </Text>
                </View>
              </React.Fragment>
            ))}
          </View>

          {/* Staff Pill: स्वयंसेवक ऐप / VOLUNTEER APP */}
          <NavyPill
            height={Math.round(45 * scale)}
            borderWidth={1.5}
            style={{
              width: Math.round(206 * scale),
              marginTop: 18 * scale,
            }}
          >
            <View style={styles.staffContent}>
              <Image
                source={images.iconPeople}
                style={[
                  styles.staffIcon,
                  {
                    width: Math.round(23 * scale),
                    height: Math.round(16 * scale),
                  },
                ]}
                resizeMode="contain"
              />
              <View style={styles.staffDivider} />
              <View>
                <Text
                  allowFontScaling={false}
                  style={[styles.staffHindi, { fontSize: Math.round(14.3 * scale) }]}
                >
                  स्वयंसेवक ऐप
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.staffEnglish, { fontSize: Math.round(12 * scale) }]}
                >
                  VOLUNTEER APP
                </Text>
              </View>
            </View>
          </NavyPill>

          {/* Tagline: हमारी टीम, मानवता की सेवा में */}
          <Text
            allowFontScaling={false}
            style={[
              styles.teamHindi,
              { fontSize: Math.round(17 * scale), lineHeight: Math.round(25 * scale), marginTop: 10 * scale },
            ]}
          >
            हमारी टीम, मानवता की सेवा में
          </Text>
          <Text
            allowFontScaling={false}
            style={[
              styles.teamEnglish,
              { fontSize: Math.round(16 * scale), lineHeight: Math.round(22 * scale), marginTop: -2 * scale },
            ]}
          >
            Our Team, In Service of Humanity
          </Text>

          {/* Lotus Divider */}
          <Image
            source={images.dividerLotus}
            style={{
              width: Math.round(126 * scale),
              height: Math.round(126 * scale * (102 / 900)),
              marginTop: 3 * scale,
            }}
            resizeMode="contain"
          />
        </Animated.View>
      </Pressable>

      {/* Loading Progress Bar positioned gently over the river waters */}
      <View style={[styles.loaderContainer, { bottom: Math.max(Math.round(height * 0.131 - 7), insets.bottom + 16) }]}>
        <SplashLoader progress={progress} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF5EE',
  },
  content: {
    flex: 1,
    alignItems: 'center',
  },
  highlights: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  highlight: {
    flex: 1,
    alignItems: 'center',
  },
  highlightIcon: {
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  highlightDivider: {
    width: 1,
    height: 58,
    backgroundColor: 'rgba(217, 162, 27, 0.45)',
    marginTop: 9,
  },
  highlightHindi: {
    fontFamily: typography.fonts.bold,
    color: '#082855',
    fontWeight: '700',
    lineHeight: 21,
  },
  highlightEnglish: {
    fontFamily: typography.fonts.medium,
    color: '#214376',
    lineHeight: 15,
    marginTop: -4,
  },
  staffContent: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 23,
  },
  staffIcon: {
    tintColor: '#F5CE68',
  },
  staffDivider: {
    width: 1.2,
    height: 26,
    backgroundColor: 'rgba(245, 206, 104, 0.55)',
    marginLeft: 17,
    marginRight: 27,
  },
  staffHindi: {
    fontFamily: typography.fonts.bold,
    color: '#FFFFFF',
    fontWeight: '700',
    lineHeight: 21,
  },
  staffEnglish: {
    fontFamily: typography.fonts.bold,
    color: '#FFFFFF',
    fontWeight: '700',
    lineHeight: 13,
    letterSpacing: 0.8,
  },
  teamHindi: {
    fontFamily: typography.fonts.bold,
    color: '#082855',
    textAlign: 'center',
    lineHeight: 22,
  },
  teamEnglish: {
    fontFamily: typography.fonts.bold,
    color: '#082855',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  loaderContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    pointerEvents: 'none',
  },
});
