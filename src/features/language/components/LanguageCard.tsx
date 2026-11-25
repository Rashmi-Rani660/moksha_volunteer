import React from 'react';
import {
  Image,
  ImageSourcePropType,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { AppLanguage } from '../LanguageContext';

export interface LanguageOption {
  code: AppLanguage;
  glyph: string;
  glyphColor: string;
  badgeColor: string;
  nativeName: string;
  /** Overrides the default native-name font size (px at 390 width). */
  nativeFontSize?: number;
  name: string;
  templeImage: ImageSourcePropType;
}

interface LanguageCardProps {
  option: LanguageOption;
  selected: boolean;
  onPress: () => void;
}

export const LanguageCard: React.FC<LanguageCardProps> = ({ option, selected, onPress }) => {
  const { width } = useWindowDimensions();
  const scale = Math.min(Math.max(width / 390, 0.88), 1.15);
  const cardWidth = Math.round(150 * scale);
  const cardHeight = Math.round(168 * scale);
  const templeWidth = Math.round(133 * scale);
  const templeHeight = Math.round(42 * scale);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.92}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${option.nativeName}, ${option.name}`}
      style={[
        styles.card,
        selected ? styles.cardSelected : styles.cardIdle,
        {
          width: cardWidth,
          height: cardHeight,
          borderRadius: Math.round(14 * scale),
          paddingTop: Math.round(17 * scale),
        },
      ]}
    >
      {/* Round Glyph Badge */}
      <View
        style={[
          styles.badge,
          {
            width: Math.round(54 * scale),
            height: Math.round(54 * scale),
            borderRadius: Math.round(27 * scale),
            backgroundColor: option.badgeColor,
          },
        ]}
      >
        <Text
          allowFontScaling={false}
          style={[
            styles.glyph,
            {
              fontSize: Math.round(28 * scale),
              lineHeight: Math.round(42 * scale),
              color: option.glyphColor,
            },
          ]}
        >
          {option.glyph}
        </Text>
      </View>

      {/* Native Language Name */}
      <Text
        allowFontScaling={false}
        style={[
          styles.nativeName,
          {
            fontSize: (option.nativeFontSize ?? 18) * scale,
            lineHeight: Math.round(30 * scale),
            marginTop: Math.round(3 * scale),
          },
        ]}
      >
        {option.nativeName}
      </Text>

      {/* English Language Subtitle */}
      <Text
        allowFontScaling={false}
        style={[
          styles.name,
          {
            fontSize: 12 * scale,
            lineHeight: Math.round(18 * scale),
          },
        ]}
      >
        {option.name}
      </Text>

      {/* Temple Artwork with Flying Birds */}
      <View style={[styles.art, { bottom: Math.round(6 * scale) }]}>
        <Image
          source={option.templeImage}
          style={{ width: templeWidth, height: templeHeight }}
          resizeMode="contain"
        />
      </View>

      {/* Selection Checkmark Badge */}
      {selected && (
        <View
          style={[
            styles.check,
            {
              width: Math.round(21 * scale),
              height: Math.round(21 * scale),
              borderRadius: Math.round(10.5 * scale),
            },
          ]}
        >
          <Svg width={12} height={12} viewBox="0 0 20 20">
            <Polyline
              points="4,10.5 8.5,15 16,5.5"
              stroke="#FFFFFF"
              strokeWidth={2.8}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    elevation: 4,
    shadowColor: colors.brand.navyDeep,
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    borderWidth: 1.2,
  },
  cardSelected: {
    backgroundColor: '#FDF6EA',
    borderColor: '#D9B25F',
  },
  cardIdle: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(0, 0, 0, 0.06)',
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    fontFamily: typography.fonts.bold,
    fontWeight: '700',
    textAlign: 'center',
  },
  nativeName: {
    fontFamily: typography.fonts.bold,
    color: '#082855',
    fontWeight: '700',
  },
  name: {
    fontFamily: typography.fonts.medium,
    color: '#6B7B96',
    marginTop: 0,
  },
  art: {
    position: 'absolute',
    alignSelf: 'center',
  },
  check: {
    position: 'absolute',
    top: -4,
    right: -2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#C68A1B',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
});
