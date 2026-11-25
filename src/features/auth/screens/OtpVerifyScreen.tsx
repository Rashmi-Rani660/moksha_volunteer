import React, { useCallback, useEffect, useRef, useState } from 'react';
import { USE_STATIC_DATA } from '../../../services/api/apiClient';
import {
  Alert,
  Animated,
  BackHandler,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import {
  BrandLockup,
  NavyPill,
  ScenicBackground,
  ValuePillars,
} from '../../../components/brand';
import { useDesignScale } from '../../../theme/responsive';
import { typography } from '../../../theme/typography';
import { useLanguage } from '../../language/LanguageContext';
import { authService } from '../services/authService';

const STATIC_OTP = '123456';
const RESEND_TIMEOUT_SECONDS = 28;

export const OtpVerifyScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'OtpVerify'>>();
  const route = useRoute<ScreenRouteProp<'OtpVerify'>>();
  const { s } = useDesignScale();
  const insets = useSafeAreaInsets();
  const { language } = useLanguage();

  const mobileNumber = route.params?.mobileNumber || '';
  const formattedMobile =
    mobileNumber.length === 10
      ? `+91 ${mobileNumber.slice(0, 5)} ${mobileNumber.slice(5)}`
      : `+91 ${mobileNumber}`;

  // The 6 OTP digits come from a real (invisible) input laid over the boxes, so the user can type
  // them, paste them, or let the keyboard offer the SMS / WhatsApp code.
  const [otp, setOtp] = useState('');
  const otpDigits = Array.from({ length: 6 }, (_, i) => otp[i] ?? '');
  const activeBoxIndex = Math.min(otp.length, 5);
  const [secondsLeft, setSecondsLeft] = useState<number>(RESEND_TIMEOUT_SECONDS);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isVerified, setIsVerified] = useState<boolean>(false);
  const otpInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  const verifyingRef = useRef(false);

  // Blinking cursor animation for the active empty box
  const cursorOpacity = useRef(new Animated.Value(1)).current;

  // Hardware BackHandler
  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return true;
    }
    navigation.navigate('Login');
    return true;
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
      return () => sub.remove();
    }, [handleBack])
  );

  // Blinking cursor loop
  useEffect(() => {
    const blink = Animated.loop(
      Animated.sequence([
        Animated.timing(cursorOpacity, {
          toValue: 0,
          duration: 500,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(cursorOpacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ])
    );
    blink.start();
    return () => blink.stop();
  }, [cursorOpacity]);

  // Static data mode: fill the code in by itself (digit by digit) and verify, like an SMS auto-read.
  useEffect(() => {
    if (!USE_STATIC_DATA) {
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    STATIC_OTP.split('').forEach((_, i) => {
      timers.push(setTimeout(() => setOtp(STATIC_OTP.slice(0, i + 1)), 900 + i * 220));
    });
    timers.push(setTimeout(() => performVerification(STATIC_OTP), 900 + STATIC_OTP.length * 220 + 300));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resend Countdown Timer
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [secondsLeft]);

  const performVerification = async (code: string) => {
    if (verifyingRef.current) {
      return;
    }
    verifyingRef.current = true;
    setIsVerifying(true);
    try {
      await authService.verifyOtp(mobileNumber.replace(/\D/g, ''), code);
      setIsVerified(true);
      setTimeout(() => {
        navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
      }, 400);
    } catch (error: any) {
      setOtp('');
      Alert.alert(
        language === 'hi' ? 'सत्यापन विफल' : 'Verification failed',
        error?.message ||
          (language === 'hi' ? 'गलत ओटीपी। कृपया दोबारा कोशिश करें।' : 'Invalid OTP. Please try again.'),
      );
      otpInput.current?.focus();
    } finally {
      verifyingRef.current = false;
      setIsVerifying(false);
    }
  };

  const handleOtpChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 6);
    setOtp(digits);
    // Verify as soon as the sixth digit is in.
    if (digits.length === 6) {
      performVerification(digits);
    }
  };

  const handleManualVerifyPress = () => {
    if (otp.length === 6) {
      performVerification(otp);
    } else {
      Alert.alert(
        language === 'hi' ? 'ओटीपी दर्ज करें' : 'Enter OTP',
        language === 'hi' ? 'कृपया 6-अंकीय ओटीपी दर्ज करें।' : 'Please enter the 6-digit OTP.',
      );
      otpInput.current?.focus();
    }
  };

  const handleResendOtp = async () => {
    try {
      await authService.sendOtp(mobileNumber.replace(/\D/g, ''));
      setOtp('');
      setSecondsLeft(RESEND_TIMEOUT_SECONDS);
      otpInput.current?.focus();
    } catch (error: any) {
      Alert.alert(
        language === 'hi' ? 'ओटीपी नहीं भेजा जा सका' : 'Could not resend OTP',
        error?.message || (language === 'hi' ? 'कृपया दोबारा कोशिश करें।' : 'Please try again.'),
      );
    }
  };

  const handleContactHr = () => {
    Alert.alert(
      language === 'hi' ? 'मदद चाहिए?' : 'Need Help?',
      language === 'hi'
        ? 'वॉलंटियर समन्वयक से संपर्क करें: support@mokshasewa.org'
        : 'Contact Volunteer Coordinator: support@mokshasewa.org'
    );
  };

  const formatTimer = (sec: number) => {
    const minutes = Math.floor(sec / 60);
    const seconds = sec % 60;
    return `${minutes < 10 ? '0' : ''}${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const isHindi = language === 'hi';

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      {/* Scenic background: autumn leaves, cloudy sky, sunrise over the ghats */}
      <ScenicBackground variant="staffLogin" />

      {/* Back chevron, top-left */}
      <TouchableOpacity
        onPress={handleBack}
        hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={[
          styles.backButton,
          { left: s(70 - 24), top: s(105 - 24), width: s(48), height: s(48) },
        ]}
      >
        <Svg width={s(45)} height={s(45)} viewBox="0 0 24 24" fill="none">
          <Path
            d="M15 19l-7-7 7-7"
            stroke="#082855"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </TouchableOpacity>

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingTop: s(115), paddingBottom: s(60) + insets.bottom }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand Lockup */}
          <View style={styles.brandContainer}>
            <BrandLockup
              logoWidth={173}
              showGlow={true}
              compact={true}
              metrics={{
                trustSize: 9.4,
                trustGap: 1.5,
                dividerWidth: 131,
                dividerGapTop: -0.5,
                dividerGapBottom: 2.5,
                taglineSize: 16.3,
                englishSize: 10.9,
                englishGap: 0,
              }}
            />
          </View>

          {/* Three Value Pillars */}
          <ValuePillars
            labels={{
              service: isHindi ? 'सेवा' : 'Service',
              respect: isHindi ? 'सम्मान' : 'Respect',
              support: isHindi ? 'सहयोग' : 'Support',
            }}
            width={s(444)}
            iconBoxHeight={s(46)}
            dividerHeight={s(60)}
            iconSizes={[
              { w: s(46), h: s(45) },
              { w: s(51), h: s(40) },
              { w: s(38), h: s(43) },
            ]}
            fontSize={s(19.7)}
            lineHeight={s(26)}
            style={{ marginTop: s(18), marginBottom: s(24) }}
          />

          {/* Frosted Card: OTP Verification */}
          <View
            style={[
              styles.card,
              {
                marginHorizontal: s(44),
                paddingHorizontal: s(44),
                paddingTop: s(27),
                paddingBottom: s(39),
                borderRadius: s(24),
              },
            ]}
          >
            <Text
              allowFontScaling={false}
              style={[styles.cardTitle, { fontSize: s(36), lineHeight: s(56) }]}
            >
              {isHindi ? 'ओटीपी सत्यापन' : 'OTP Verification'}
            </Text>

            <Text
              allowFontScaling={false}
              style={[
                styles.cardSubtitle,
                { fontSize: s(23.5), lineHeight: s(29), marginTop: s(4.5) },
              ]}
            >
              {isHindi
                ? 'हमने आपके पंजीकृत मोबाइल नंबर पर 6-अंकीय ओटीपी भेजा है '
                : 'We have sent a 6-digit OTP to your registered\nmobile number '}
              <Text allowFontScaling={false} style={[styles.mobileHighlight, { fontSize: s(25) }]}>
                {formattedMobile}
              </Text>
            </Text>

            {/* 6 OTP boxes: the digits are typed (or pasted / suggested by the keyboard) into the invisible input laid over them */}
            <View style={[styles.otpBoxesRow, { width: s(500), marginTop: s(33.5) }]}>
              {otpDigits.map((digit, index) => {
                const isActive = index === activeBoxIndex;
                const isFilled = digit.length > 0;

                return (
                  <View
                    key={`otp-box-${index}`}
                    style={[
                      styles.otpBox,
                      { width: s(73), height: s(73), borderRadius: s(15) },
                      isFilled && styles.otpBoxFilled,
                      isActive && !isFilled && styles.otpBoxActive,
                      isVerified && styles.otpBoxSuccess,
                    ]}
                  >
                    {isFilled ? (
                      <Text
                        allowFontScaling={false}
                        style={[styles.otpDigitText, { fontSize: s(38) }]}
                      >
                        {digit}
                      </Text>
                    ) : isActive ? (
                      <Animated.View
                        style={[
                          styles.cursorLine,
                          { opacity: cursorOpacity, height: s(38) },
                        ]}
                      />
                    ) : null}
                  </View>
                );
              })}
              <TextInput
                ref={otpInput}
                value={otp}
                onChangeText={handleOtpChange}
                autoFocus
                editable={!isVerifying}
                keyboardType="number-pad"
                maxLength={6}
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
                caretHidden
                contextMenuHidden={false}
                accessibilityLabel={isHindi ? 'ओटीपी दर्ज करें' : 'Enter OTP'}
                style={styles.hiddenOtpInput}
              />
            </View>

            {/* Resend OTP in 00:xx */}
            <View style={[styles.resendRow, { marginTop: s(21) }]}>
              {secondsLeft > 0 ? (
                <Text
                  allowFontScaling={false}
                  style={[styles.resendLabel, { fontSize: s(21.5), lineHeight: s(30) }]}
                >
                  {isHindi ? 'ओटीपी पुनः भेजें: ' : 'Resend OTP in '}
                  <Text allowFontScaling={false} style={[styles.resendTimer, { fontSize: s(22) }]}>
                    {formatTimer(secondsLeft)}
                  </Text>
                </Text>
              ) : (
                <TouchableOpacity onPress={handleResendOtp} activeOpacity={0.7} accessibilityRole="button">
                  <Text
                    allowFontScaling={false}
                    style={[styles.resendAction, { fontSize: s(22), lineHeight: s(30) }]}
                  >
                    {isHindi ? 'ओटीपी पुनः भेजें' : 'Resend OTP'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Verify OTP Button */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleManualVerifyPress}
              disabled={isVerifying}
              style={{ marginTop: s(23) }}
              accessibilityRole="button"
              accessibilityLabel="Verify OTP"
            >
              <NavyPill height={s(72)} borderWidth={1} style={styles.verifyPill}>
                <Text
                  allowFontScaling={false}
                  style={[styles.verifyButtonText, { fontSize: s(28) }]}
                >
                  {isVerifying
                    ? isHindi
                      ? 'सत्यापित हो रहा है...'
                      : 'Verifying...'
                    : isHindi
                    ? 'ओटीपी सत्यापित करें'
                    : 'Verify OTP'}
                </Text>
                {!isVerifying && (
                  <View style={[styles.buttonArrowWrap, { right: s(34) }]}>
                    <Svg width={s(34)} height={s(34)} viewBox="0 0 24 24" fill="none">
                      <Path
                        d="M4 12h16M13 5l7 7-7 7"
                        stroke="#FFFFFF"
                        strokeWidth={1.8}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </Svg>
                  </View>
                )}
              </NavyPill>
            </TouchableOpacity>

            {/* OR Divider Line */}
            <View style={[styles.orRow, { marginTop: s(20) }]}>
              <View style={styles.orLine} />
              <Text
                allowFontScaling={false}
                style={[styles.orText, { fontSize: s(22.6), lineHeight: s(30), marginHorizontal: s(22) }]}
              >
                OR
              </Text>
              <View style={styles.orLine} />
            </View>

            {/* Need Help? Box */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleContactHr}
              style={[
                styles.helpPillContainer,
                {
                  marginTop: s(17),
                  height: s(97),
                  borderRadius: s(16),
                  paddingHorizontal: s(10),
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Need Help Contact HR"
            >
              <View
                style={[
                  styles.helpIconCircle,
                  { width: s(68), height: s(68), borderRadius: s(34) },
                ]}
              >
                <Svg width={s(34)} height={s(34)} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
                    fill="#082855"
                  />
                </Svg>
              </View>

              <View style={[styles.helpTextWrap, { marginLeft: s(23) }]}>
                <Text
                  allowFontScaling={false}
                  style={[styles.helpTitle, { fontSize: s(22.3), lineHeight: s(29) }]}
                >
                  {isHindi ? 'मदद चाहिए?' : 'Need Help?'}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.helpSubtitle, { fontSize: s(20.2), lineHeight: s(29) }]}
                >
                  {isHindi ? 'वॉलंटियर समन्वयक से संपर्क करें' : 'Contact Volunteer Coordinator'}
                </Text>
              </View>

              <Svg width={s(26)} height={s(26)} viewBox="0 0 24 24" fill="none" style={{ marginRight: s(8) }}>
                <Path
                  d="M9 18l6-6-6-6"
                  stroke="#082855"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  // Invisible but focusable: covers the OTP boxes so tapping them opens the keyboard.
  hiddenOtpInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0.02,
    color: 'transparent',
  },
  root: {
    flex: 1,
    backgroundColor: '#FAF5EE',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  backButton: {
    position: 'absolute',
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    shadowColor: '#082855',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 6,
  },
  cardTitle: {
    fontFamily: typography.fonts.serifBold,
    color: '#082855',
    textAlign: 'center',
  },
  cardSubtitle: {
    fontFamily: typography.fonts.regular,
    color: '#5B6B85',
    textAlign: 'center',
  },
  mobileHighlight: {
    fontFamily: typography.fonts.bold,
    color: '#082855',
  },
  otpBoxesRow: {
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  otpBox: {
    borderWidth: 1.2,
    borderColor: '#D3DCE9',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBoxActive: {
    borderColor: '#12306B',
    borderWidth: 1.6,
    backgroundColor: '#FFFFFF',
  },
  otpBoxFilled: {
    borderColor: '#12306B',
    borderWidth: 1.4,
    backgroundColor: '#FFFFFF',
  },
  otpBoxSuccess: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  cursorLine: {
    width: 2,
    backgroundColor: '#12306B',
    borderRadius: 1,
  },
  otpDigitText: {
    fontFamily: typography.fonts.bold,
    color: '#082855',
  },
  resendRow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  resendLabel: {
    fontFamily: typography.fonts.regular,
    color: '#6B7A92',
  },
  resendTimer: {
    fontFamily: typography.fonts.bold,
    color: '#082855',
  },
  resendAction: {
    fontFamily: typography.fonts.bold,
    color: '#082855',
    textDecorationLine: 'underline',
  },
  verifyPill: {
    width: '100%',
  },
  verifyButtonText: {
    fontFamily: typography.fonts.semibold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  buttonArrowWrap: {
    position: 'absolute',
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#D5DBE5',
  },
  orText: {
    fontFamily: typography.fonts.medium,
    color: '#7C8AA0',
  },
  helpPillContainer: {
    backgroundColor: '#E9F1FC',
    flexDirection: 'row',
    alignItems: 'center',
  },
  helpIconCircle: {
    backgroundColor: '#D9E7FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpTextWrap: {
    flex: 1,
  },
  helpTitle: {
    fontFamily: typography.fonts.bold,
    color: '#082855',
  },
  helpSubtitle: {
    fontFamily: typography.fonts.regular,
    color: '#5B6B82',
  },
});
