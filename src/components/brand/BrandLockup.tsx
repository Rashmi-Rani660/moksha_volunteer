import React from 'react';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { images } from '../../assets';
import { typography } from '../../theme/typography';

const LOGO_RATIO = 833 / 1000;

/** Soft blurred white copies of the logo, widest/softest first. */
const GLOW_LAYERS = [
  { scale: 1.3, blur: 30, opacity: 0.55 },
  { scale: 1.16, blur: 18, opacity: 0.6 },
  { scale: 1.05, blur: 9, opacity: 0.6 },
];

/** Small 3-petal golden lotus emblem matching UI mockups */
export const GoldenLotusEmblem: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <Svg width={size} height={size * 0.72} viewBox="0 0 32 23" fill="none">
    <Defs>
      <LinearGradient id="emblemGold" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0%" stopColor="#FBD873" />
        <Stop offset="50%" stopColor="#D9A128" />
        <Stop offset="100%" stopColor="#AA7516" />
      </LinearGradient>
      <LinearGradient id="emblemGoldCenter" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0%" stopColor="#FFF1AA" />
        <Stop offset="60%" stopColor="#E2A72B" />
        <Stop offset="100%" stopColor="#B67F19" />
      </LinearGradient>
    </Defs>
    {/* Center flame petal */}
    <Path
      d="M16 1.5 C18.8 6.5 19.8 13.5 16 21.5 C12.2 13.5 13.2 6.5 16 1.5 Z"
      fill="url(#emblemGoldCenter)"
      stroke="#D9A128"
      strokeWidth={0.8}
    />
    {/* Left petal */}
    <Path
      d="M16 21.5 C10.5 19.5 4.5 16.5 5.5 10.5 C8.5 8.5 13.2 12.5 16 21.5 Z"
      fill="url(#emblemGold)"
      stroke="#D9A128"
      strokeWidth={0.8}
    />
    {/* Right petal */}
    <Path
      d="M16 21.5 C21.5 19.5 27.5 16.5 26.5 10.5 C23.5 8.5 18.8 12.5 16 21.5 Z"
      fill="url(#emblemGold)"
      stroke="#D9A128"
      strokeWidth={0.8}
    />
  </Svg>
);

interface BrandLockupProps {
  /** Logo width in px. */
  logoWidth?: number;
  logoGap?: number;
  /** Whether to render a soft white glow that follows the logo's shape. */
  showGlow?: boolean;
  /** Use smaller, refined typography for secondary screens. */
  compact?: boolean;
  /** Show the Hindi / English journey taglines under the lotus divider. */
  showTagline?: boolean;
  /** Bold "A Namo Gange Trust Initiative" line. */
  boldTrust?: boolean;
  /** Bold "With You on the Final Journey" line. */
  boldEnglish?: boolean;
  /** Per-screen overrides (unscaled px) for text sizes, divider width and vertical gaps. */
  metrics?: Partial<LockupMetrics>;
}

interface LockupMetrics {
  trustSize: number;
  dividerWidth: number;
  taglineSize: number;
  englishSize: number;
  trustGap: number;
  dividerGapTop: number;
  dividerGapBottom: number;
  englishGap: number;
}

/** Logo, golden lotus emblem, and journey taglines matching the reference UI. */
export const BrandLockup: React.FC<BrandLockupProps> = ({
  logoWidth = 205,
  showGlow = false,
  compact = false,
  showTagline = true,
  boldTrust = false,
  boldEnglish = false,
  metrics,
}) => {
  const { width } = useWindowDimensions();
  const scale = Math.min(Math.max(width / 390, 0.88), 1.15);
  const finalLogoWidth = Math.round(logoWidth * scale);
  const isCompact = compact || logoWidth <= 185;

  const trustSize = (metrics?.trustSize ?? (isCompact ? 11 : 12.5)) * scale;
  const dividerWidth = Math.round((metrics?.dividerWidth ?? (isCompact ? 95 : 115)) * scale);
  const taglineSize = (metrics?.taglineSize ?? (isCompact ? 17 : 19.5)) * scale;
  const englishSize = (metrics?.englishSize ?? (isCompact ? 11.5 : 13)) * scale;
  const trustGap = Math.round((metrics?.trustGap ?? 3) * scale);
  const dividerGapTop = Math.round((metrics?.dividerGapTop ?? 4) * scale);
  const dividerGapBottom = Math.round((metrics?.dividerGapBottom ?? 4) * scale);
  const englishGap = Math.round((metrics?.englishGap ?? 1) * scale);
  const logoHeight = finalLogoWidth * LOGO_RATIO;

  return (
    <View style={styles.container}>
      {/* White glow that follows the logo's own silhouette (tinted + blurred copies) */}
      {showGlow && (
        <View
          pointerEvents="none"
          style={[
            styles.glowWrapper,
            { width: finalLogoWidth, height: logoHeight },
          ]}
        >
          {GLOW_LAYERS.map(layer => {
            const w = finalLogoWidth * layer.scale;
            const h = logoHeight * layer.scale;
            return (
              <Image
                key={layer.scale}
                source={images.logo}
                blurRadius={layer.blur}
                resizeMode="contain"
                style={{
                  position: 'absolute',
                  width: w,
                  height: h,
                  left: (finalLogoWidth - w) / 2,
                  top: (logoHeight - h) / 2,
                  tintColor: '#FFFFFF',
                  opacity: layer.opacity,
                }}
              />
            );
          })}
        </View>
      )}

      <Image
        source={images.logo}
        style={{ width: finalLogoWidth, height: logoHeight }}
        resizeMode="contain"
        accessibilityLabel="Moksha Sewa Volunteer"
      />
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        style={[
          styles.trust,
          boldTrust && styles.trustBold,
          {
            fontSize: trustSize,
            lineHeight: Math.round(trustSize * 1.3),
            marginTop: trustGap,
          },
        ]}
      >
        A Namo Gange Trust Initiative
      </Text>

      {/* Golden Lotus Line Divider */}
      <Image
        source={images.dividerLotus}
        style={{
          width: dividerWidth,
          height: Math.round(dividerWidth * (102 / 900)),
          marginTop: dividerGapTop,
          marginBottom: dividerGapBottom,
        }}
        resizeMode="contain"
      />

      {showTagline && (
        <>
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={[
            styles.tagline,
            {
              fontSize: taglineSize,
              lineHeight: Math.round(taglineSize * 1.3),
            },
          ]}
        >
          अंतिम यात्रा में साथ
        </Text>
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={[
            styles.taglineEnglish,
            boldEnglish && styles.taglineEnglishBold,
            {
              fontSize: englishSize,
              lineHeight: Math.round(englishSize * 1.3),
              marginTop: englishGap,
            },
          ]}
        >
          With You on the Final Journey
        </Text>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    minWidth: 0,
    position: 'relative',
  },
  glowWrapper: {
    position: 'absolute',
    top: 0,
  },
  trust: {
    fontFamily: typography.fonts.medium,
    color: '#082855',
    textAlign: 'center',
    letterSpacing: 0.25,
  },
  trustBold: {
    fontFamily: typography.fonts.bold,
  },
  tagline: {
    fontFamily: typography.fonts.bold,
    color: '#082855',
    textAlign: 'center',
    fontWeight: '700',
  },
  taglineEnglishBold: {
    fontFamily: typography.fonts.bold,
  },
  taglineEnglish: {
    fontFamily: typography.fonts.medium,
    color: '#1E3F72',
    textAlign: 'center',
  },
});


