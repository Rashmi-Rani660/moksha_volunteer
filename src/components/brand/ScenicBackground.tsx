import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { images } from '../../assets';

export type ScenicVariant = 'splash' | 'language' | 'login' | 'staffLogin' | 'home';

/**
 * [offset, opacity] stops of the soft white/cream haze laid over the sky so the logo and
 * content sit on a bright wash; it fades out before the sunrise so the ghat and river stay vivid.
 */
/** Extra soft white bloom (ellipse) behind the logo: [cx, cy, rx, ry] as fractions of the screen. */
const BLOOM: Partial<Record<ScenicVariant, [number, number, number, number]>> = {
  staffLogin: [0.5, 0.2, 0.5, 0.17],
  home: [0.5, 0.1, 0.5, 0.1],
};

const HAZE_STOPS: Partial<Record<ScenicVariant, Array<[number, number]>>> = {
  language: [
    [0, 0.5],
    [0.06, 0.7],
    [0.14, 0.93],
    [0.46, 0.95],
    [0.56, 0.75],
    [0.66, 0.35],
    [0.76, 0],
  ],
  // Starts below the navy corner at the top so it stays dark.
  staffLogin: [
    [0, 0.12],
    [0.1, 0.22],
    [0.4, 0.3],
    [0.55, 0.12],
    [0.7, 0],
  ],
  home: [
    [0, 0.35],
    [0.1, 0.45],
    [0.2, 0.35],
    [0.3, 0.12],
    [0.4, 0],
  ],
  splash: [
    [0, 0],
    [0.09, 0],
    [0.14, 0.55],
    [0.3, 0.6],
    [0.42, 0.5],
    [0.52, 0.2],
    [0.58, 0],
  ],
};

interface ScenicBackgroundProps {
  variant: ScenicVariant;
  /** Moves the photo up by this many px (the haze and bloom stay put), to bring lower scenery into view. */
  photoOffsetY?: number;
}

/**
 * Full-bleed crisp scenic background photo.
 * - 'splash': sunrise on the ghat with gentle ivory-to-sunrise wash matching UI mock.
 * - 'language': custom vertical wallpaper with leaf and wave (language-bg.png).
 * - 'login': pristine scenic wallpaper with autumn leaf branch, sunrise over Ganga ghats and wave ribbons.
 */
export const ScenicBackground: React.FC<ScenicBackgroundProps> = ({ variant, photoOffsetY = 0 }) => {
  const bgSource =
    variant === 'language'
      ? images.languageBackground
      : variant === 'login'
      ? images.loginBackground
      : variant === 'staffLogin'
      ? images.loginScene
      : variant === 'home'
      ? images.homeScene
      : images.splashBackground;

  const hazeStops = HAZE_STOPS[variant];
  const bloom = BLOOM[variant];

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image
        source={bgSource}
        style={[styles.photo, photoOffsetY > 0 && { top: -photoOffsetY }]}
        resizeMode="cover"
      />
      {hazeStops && (
        <Svg style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="sceneHaze" x1="0" y1="0" x2="0" y2="1">
              {hazeStops.map(([offset, opacity]) => (
                <Stop key={offset} offset={offset} stopColor="#FFFCF6" stopOpacity={opacity} />
              ))}
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#sceneHaze)" />
        </Svg>
      )}
      {bloom && (
        <Svg style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient
              id="sceneBloom"
              cx={bloom[0]}
              cy={bloom[1]}
              rx={bloom[2]}
              ry={bloom[3]}
              fx={bloom[0]}
              fy={bloom[1]}
            >
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.85} />
              <Stop offset="0.55" stopColor="#FFFFFF" stopOpacity={0.6} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#sceneBloom)" />
        </Svg>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  photo: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
});

