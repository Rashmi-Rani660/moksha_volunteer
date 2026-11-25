import React, { useCallback, useState } from 'react';
import {
  BackHandler,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path, Polyline } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NavigationProp } from '../../../navigation/types';
import { images } from '../../../assets';
import {
  BrandLockup,
  NavyPill,
  ScenicBackground,
} from '../../../components/brand';
import { typography } from '../../../theme/typography';
import { AppLanguage, useLanguage } from '../LanguageContext';
import { LanguageCard, LanguageOption } from '../components/LanguageCard';

const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: 'hi',
    glyph: 'अ',
    glyphColor: '#2D2319',
    badgeColor: '#F5E8D3',
    nativeName: 'हिंदी',
    name: 'Hindi',
    templeImage: images.templeHindi,
  },
  {
    code: 'en',
    glyph: 'A',
    glyphColor: '#082855',
    nativeFontSize: 14.5,
    badgeColor: '#D8ECFF',
    nativeName: 'English',
    name: 'English',
    templeImage: images.templeEnglish,
  },
];

export const LanguageSelectScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'LanguageSelect'>>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scale = Math.min(Math.max(width / 390, 0.88), 1.15);
  const { language, setLanguage } = useLanguage();
  const [selected, setSelected] = useState<AppLanguage>(language);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Splash');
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

  const handleContinue = () => {
    setLanguage(selected);
    navigation.navigate('Login');
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <ScenicBackground variant="language" />

      {/* Sleek Navy Back Chevron matching UI mockup */}
      <TouchableOpacity
        onPress={handleBack}
        hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={[
          styles.backButton,
          { top: Math.max(insets.top + 6, 40) },
        ]}
      >
        <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
          <Path
            d="M11 5L4 12l7 7M4 12h17"
            stroke="#082855"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </TouchableOpacity>

      <View style={[styles.content, { paddingTop: Math.max(Math.round(width * 0.193), insets.top + 20), paddingBottom: insets.bottom }]}>
        <BrandLockup
          logoWidth={180}
          showGlow={true}
          compact={true}
          metrics={{
            trustSize: 9.8,
            trustGap: -1,
            dividerWidth: 144,
            dividerGapTop: -1,
            dividerGapBottom: 3,
            taglineSize: 17.6,
            englishSize: 12.2,
            englishGap: -2,
          }}
        />

        <Text
          allowFontScaling={false}
          style={[
            styles.title,
            {
              fontSize: 24.6 * scale,
              lineHeight: Math.round(30 * scale),
              marginTop: 9 * scale,
            },
          ]}
        >
          Select Your Language
        </Text>
        <Text
          allowFontScaling={false}
          style={[
            styles.subtitle,
            {
              fontSize: Math.round(12.5 * scale),
              lineHeight: Math.round(16 * scale),
              marginTop: 5 * scale,
            },
          ]}
        >
          {'Choose your preferred language\nto continue'}
        </Text>

        {/* 2 Language Cards (Hindi with gold temple & English with blue temple) */}
        <View
          style={[
            styles.cards,
            {
              marginTop: 18 * scale,
              gap: 12 * scale,
            },
          ]}
          accessibilityRole="radiogroup"
        >
          {LANGUAGE_OPTIONS.map(option => (
            <LanguageCard
              key={option.code}
              option={option}
              selected={option.code === selected}
              onPress={() => setSelected(option.code)}
            />
          ))}
        </View>

        {/* Continue Button */}
        <TouchableOpacity
          onPress={handleContinue}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Continue"
          hitSlop={{ top: 12, bottom: 12, left: 16, right: 16 }}
          style={{ marginTop: 19 * scale }}
        >
          <NavyPill
            height={Math.round(40 * scale)}
            borderWidth={1.5}
            style={{ width: Math.round(224 * scale) }}
          >
            <View style={styles.continueRow}>
              <Text
                allowFontScaling={false}
                style={[
                  styles.continueText,
                  { fontSize: 13.5 * scale },
                ]}
              >
                Continue
              </Text>
              <Svg width={9} height={14} viewBox="0 0 16 26" style={styles.chevron}>
                <Polyline
                  points="3,3 13,13 3,23"
                  stroke="#FFFFFF"
                  strokeWidth={2.4}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
          </NavyPill>
        </TouchableOpacity>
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
  backButton: {
    position: 'absolute',
    left: 12,
    zIndex: 999,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: typography.fonts.serifBold,
    color: '#082855',
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: typography.fonts.regular,
    color: '#4A607A',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  cards: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueRow: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueText: {
    fontFamily: typography.fonts.semibold,
    color: '#FFFFFF',
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  chevron: {
    position: 'absolute',
    right: 20,
  },
});
