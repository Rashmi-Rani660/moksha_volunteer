import { isIndianMobile, sanitizeIndianMobile } from '../../../utils/phone';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Linking,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NavigationProp } from '../../../navigation/types';
import { SUPPORT } from '../../profile/support';
import {
  BrandLockup,
  NavyPill,
  ScenicBackground,
  ValuePillars,
} from '../../../components/brand';
import { typography } from '../../../theme/typography';
import { AppLanguage, useLanguage } from '../../language/LanguageContext';
import { authService } from '../services/authService';

/** Small rounded Indian flag shown next to the country code. */
const IndiaFlag: React.FC<{ width: number }> = ({ width }) => {
  const height = (width * 2) / 3;
  return (
    <Svg width={width} height={height} viewBox="0 0 24 16">
      <Rect x="0" y="0" width="24" height="5.34" rx="2" fill="#F29B34" />
      <Rect x="0" y="5.33" width="24" height="5.34" fill="#FFFFFF" />
      <Rect x="0" y="10.66" width="24" height="5.34" rx="2" fill="#2E8B3F" />
      <Rect x="0" y="2" width="24" height="12" fill="none" />
      <Circle cx="12" cy="8" r="2" fill="none" stroke="#1F3F8F" strokeWidth={0.9} />
      <Circle cx="12" cy="8" r="0.6" fill="#1F3F8F" />
    </Svg>
  );
};

const STRINGS = {
  en: {
    staffLogin: 'Volunteer Login',
    subtitle: 'Enter your registered mobile number to continue.',
    placeholder: 'Enter mobile number',
    sendOtp: 'Send OTP',
    noticeTitle: 'For registered volunteers only.',
    noticeSubtitle: 'This mobile number will be verified with volunteer records.',
    needHelp: 'Need Help?',
    contactHr: 'Contact Volunteer Coordinator',
    service: 'Service',
    respect: 'Respect',
    support: 'Support',
    invalidPhoneTitle: 'Invalid Phone Number',
    invalidPhoneMsg: 'Please enter a valid 10-digit mobile number.',
    otpSentTitle: 'OTP Sent',
    otpSentMsg: 'Verification code sent to +91 ',
    sending: 'Sending...',
    otpFailedTitle: 'Could not send OTP',
    otpFailedMsg: 'Please check your number and internet connection, then try again.',
  },
  hi: {
    staffLogin: 'वॉलंटियर लॉगिन',
    subtitle: 'जारी रखने के लिए अपना पंजीकृत मोबाइल नंबर दर्ज करें।',
    placeholder: 'मोबाइल नंबर दर्ज करें',
    sendOtp: 'ओटीपी भेजें',
    noticeTitle: 'केवल पंजीकृत स्वयंसेवकों के लिए।',
    noticeSubtitle: 'यह मोबाइल नंबर वॉलंटियर रिकॉर्ड से सत्यापित किया जाएगा।',
    needHelp: 'मदद चाहिए?',
    contactHr: 'वॉलंटियर समन्वयक से संपर्क करें',
    service: 'सेवा',
    respect: 'सम्मान',
    support: 'सहयोग',
    invalidPhoneTitle: 'अमान्य मोबाइल नंबर',
    invalidPhoneMsg: 'कृपया मान्य 10 अंकों का मोबाइल नंबर दर्ज करें।',
    otpSentTitle: 'ओटीपी भेजा गया',
    otpSentMsg: 'सत्यापन कोड +91 पर भेज दिया गया है: ',
    sending: 'भेजा जा रहा है...',
    otpFailedTitle: 'ओटीपी नहीं भेजा जा सका',
    otpFailedMsg: 'कृपया अपना नंबर और इंटरनेट कनेक्शन जांचें, फिर दोबारा कोशिश करें।',
  },
};

export const LoginScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'Login'>>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scale = Math.min(Math.max(width / 390, 0.88), 1.15);
  const s = (n: number) => Math.round(n * scale);

  const { language, setLanguage } = useLanguage();
  const [mobileNumber, setMobileNumber] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const t = STRINGS[language] || STRINGS.en;

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return true;
    }
    return false;
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
      return () => sub.remove();
    }, [handleBack])
  );

  const handleSendOtp = async () => {
    const cleaned = mobileNumber.trim();
    if (!isIndianMobile(cleaned)) {
      Alert.alert(t.invalidPhoneTitle, t.invalidPhoneMsg);
      return;
    }
    if (isSending) {
      return;
    }
    setIsSending(true);
    try {
      await authService.sendOtp(cleaned);
      navigation.navigate('OtpVerify', { mobileNumber: cleaned });
    } catch (error: any) {
      Alert.alert(t.otpFailedTitle, error?.message || t.otpFailedMsg);
    } finally {
      setIsSending(false);
    }
  };

  const handleContactHr = () => {
    const open = (url: string) => Linking.openURL(url).catch(() => undefined);
    Alert.alert(t.needHelp, t.contactHr, [
      { text: 'Call', onPress: () => open(`tel:${SUPPORT.phoneDial}`) },
      { text: 'Email', onPress: () => open(`mailto:${SUPPORT.email}`) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const langOptions: Array<{ code: AppLanguage; label: string; a11y: string }> = [
    { code: 'hi', label: 'हिंदी', a11y: 'Switch to Hindi' },
    { code: 'en', label: 'English', a11y: 'Switch to English' },
  ];

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      {/* Scenic background: autumn leaves, cloudy sky, sunrise over the ghats */}
      <ScenicBackground variant="staffLogin" />

      {/* Language switcher pill, pinned top-right */}
      <View
        style={[
          styles.langPillContainer,
          { top: Math.round(width * 0.128), right: Math.round(width * 0.046) },
        ]}
      >
        {langOptions.map(option => {
          const active = language === option.code;
          return (
            <TouchableOpacity
              key={option.code}
              activeOpacity={0.8}
              onPress={() => setLanguage(option.code)}
              style={[
                styles.langOption,
                { paddingHorizontal: s(9), height: s(27) },
                active && styles.langOptionActive,
              ]}
              accessibilityRole="button"
              accessibilityLabel={option.a11y}
            >
              <Text
                allowFontScaling={false}
                style={[
                  styles.langText,
                  { fontSize: 12.6 * scale, lineHeight: s(20) },
                  active ? styles.langTextActive : styles.langTextInactive,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(Math.round(width * 0.18), insets.top + 20),
              paddingBottom: Math.max(insets.bottom + 24, 34),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Moksha Sewa Brand Lockup */}
          <View style={styles.brandContainer}>
            <BrandLockup
              logoWidth={180}
              showGlow={true}
              compact={true}
              metrics={{
                trustSize: 9.8,
                trustGap: 1.5,
                dividerWidth: 139,
                dividerGapTop: -0.5,
                dividerGapBottom: 2.5,
                taglineSize: 16.6,
                englishSize: 11.1,
                englishGap: 0,
              }}
            />
          </View>

          {/* Three Value Pillars */}
          <ValuePillars
            labels={{ service: t.service, respect: t.respect, support: t.support }}
            width={s(258)}
            iconBoxHeight={s(33)}
            dividerHeight={s(37)}
            iconSizes={[
              { w: s(29), h: s(26) },
              { w: s(34), h: s(25) },
              { w: s(23), h: s(28) },
            ]}
            fontSize={11.3 * scale}
            lineHeight={s(15)}
            style={{ marginTop: s(6.5), marginBottom: s(14.6) }}
          />

          {/* Frosted Card: Volunteer Login */}
          <View
            style={[
              styles.loginCard,
              {
                marginHorizontal: s(21),
                paddingHorizontal: s(17),
                paddingTop: s(12),
                paddingBottom: s(14),
                borderRadius: s(18),
              },
            ]}
          >
            <Text
              allowFontScaling={false}
              style={[
                styles.cardTitle,
                { fontSize: 21.6 * scale, lineHeight: s(30) },
              ]}
            >
              {t.staffLogin}
            </Text>

            <Text
              allowFontScaling={false}
              style={[
                styles.cardSubtitle,
                { fontSize: 12 * scale, lineHeight: s(16), marginTop: s(3) },
              ]}
            >
              {t.subtitle}
            </Text>

            {/* Phone Number Input */}
            <View
              style={[
                styles.inputContainer,
                isFocused && styles.inputContainerFocused,
                { height: s(37), marginTop: s(14.7), borderRadius: s(9), paddingHorizontal: s(11) },
              ]}
            >
              <IndiaFlag width={s(24)} />
              <Text
                allowFontScaling={false}
                style={[styles.countryCodeText, { fontSize: 14 * scale, marginLeft: s(11) }]}
              >
                +91
              </Text>
              <Svg width={10} height={10} viewBox="0 0 24 24" fill="none" style={styles.chevronIcon}>
                <Path
                  d="M6 9l6 6 6-6"
                  stroke="#082855"
                  strokeWidth={2.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>

              <View style={styles.inputDivider} />

              <TextInput
                allowFontScaling={false}
                value={mobileNumber}
                onChangeText={text => setMobileNumber(sanitizeIndianMobile(text))}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                placeholder={t.placeholder}
                placeholderTextColor="#9AA6B8"
                keyboardType="phone-pad"
                maxLength={10}
                style={[styles.textInput, { fontSize: 13.2 * scale }]}
              />
            </View>

            {/* Send OTP Button */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleSendOtp}
              disabled={isSending}
              style={{ marginTop: s(9.3) }}
              accessibilityRole="button"
              accessibilityLabel={t.sendOtp}
            >
              <NavyPill height={s(36)} radius={s(9)} borderWidth={1} style={styles.sendOtpPill}>
                <Text
                  allowFontScaling={false}
                  style={[styles.sendOtpText, { fontSize: 16 * scale }]}
                >
                  {isSending ? t.sending : t.sendOtp}
                </Text>
                <View style={styles.buttonArrowWrap}>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M4 12h16M13 5l7 7-7 7"
                      stroke="#FFFFFF"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </View>
              </NavyPill>
            </TouchableOpacity>

            {/* Notice / Info Banner */}
            <View
              style={[
                styles.noticeBox,
                {
                  marginTop: s(11.4),
                  paddingVertical: s(9),
                  paddingHorizontal: s(12),
                  borderRadius: s(9),
                },
              ]}
            >
              <View style={[styles.noticeIconWrap, { width: s(28), height: s(28), borderRadius: s(14) }]}>
                <Text allowFontScaling={false} style={styles.noticeIconText}>
                  i
                </Text>
              </View>

              <View style={styles.noticeTextWrap}>
                <Text
                  allowFontScaling={false}
                  style={[styles.noticeTitle, { fontSize: 11.1 * scale, lineHeight: s(15) }]}
                >
                  {t.noticeTitle}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.noticeSubtitle, { fontSize: 10.5 * scale, lineHeight: s(14) }]}
                >
                  {t.noticeSubtitle}
                </Text>
              </View>
            </View>

            <View style={[styles.cardDivider, { marginTop: s(12) }]} />

            {/* Need Help Row */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={handleContactHr}
              style={[styles.helpRow, { marginTop: s(10.4) }]}
              accessibilityRole="button"
              accessibilityLabel={t.needHelp}
            >
              <View style={[styles.helpIconCircle, { width: s(39), height: s(39), borderRadius: s(19.5) }]}>
                <Svg width={s(17)} height={s(17)} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
                    fill="#082855"
                  />
                </Svg>
              </View>

              <View style={styles.helpTextWrap}>
                <Text
                  allowFontScaling={false}
                  style={[styles.helpTitle, { fontSize: 12.1 * scale, lineHeight: s(16) }]}
                >
                  {t.needHelp}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.helpSubtitle, { fontSize: 10.7 * scale, lineHeight: s(14) }]}
                >
                  {t.contactHr}
                </Text>
              </View>

              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M9 18l6-6-6-6"
                  stroke="#8A97AB"
                  strokeWidth={2}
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
  langPillContainer: {
    position: 'absolute',
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderRadius: 20,
    padding: 2.5,
    shadowColor: '#082855',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  langOption: {
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: 'transparent',
  },
  langOptionActive: {
    backgroundColor: '#082855',
    borderColor: '#C9A24A',
  },
  langText: {
    fontFamily: typography.fonts.medium,
  },
  langTextActive: {
    color: '#FFFFFF',
    fontFamily: typography.fonts.semibold,
  },
  langTextInactive: {
    color: '#082855',
  },
  brandContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginCard: {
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
    color: '#4B5A70',
    textAlign: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: '#D5DCE6',
    backgroundColor: '#FFFFFF',
  },
  inputContainerFocused: {
    borderColor: '#082855',
  },
  countryCodeText: {
    fontFamily: typography.fonts.bold,
    color: '#082855',
  },
  chevronIcon: {
    marginLeft: 8,
  },
  inputDivider: {
    width: 1,
    height: 17,
    backgroundColor: '#D5DCE6',
    marginHorizontal: 10,
  },
  textInput: {
    flex: 1,
    height: '100%',
    fontFamily: typography.fonts.regular,
    color: '#082855',
    paddingVertical: 0,
  },
  sendOtpPill: {
    width: '100%',
  },
  sendOtpText: {
    fontFamily: typography.fonts.semibold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  buttonArrowWrap: {
    position: 'absolute',
    right: 15,
  },
  noticeBox: {
    backgroundColor: '#E3EDFB',
    flexDirection: 'row',
    alignItems: 'center',
  },
  noticeIconWrap: {
    backgroundColor: '#082855',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeIconText: {
    fontFamily: typography.fonts.serifBold,
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 22,
    includeFontPadding: false,
  },
  noticeTextWrap: {
    marginLeft: 12,
    flex: 1,
  },
  noticeTitle: {
    fontFamily: typography.fonts.bold,
    color: '#082855',
  },
  noticeSubtitle: {
    fontFamily: typography.fonts.regular,
    color: '#3A5A80',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#D9DDE4',
  },
  helpRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  helpIconCircle: {
    backgroundColor: '#E3EDFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpTextWrap: {
    marginLeft: 13,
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
