import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useDesignScale } from '../../theme/responsive';

/** Warm cream tones taken from the sunrise photo and the app background (#FAF5EE), not pure white. */
const CREAM_TOP = '#FFF1D6';
const CREAM_MID = '#FDF3E2';
const CREAM_BOTTOM = '#FAF5EE';

interface HeaderGlowProps {
  /** How far the glow runs below its parent, to meet the white sheet when there is a gap. */
  below?: number;
}

/**
 * Soft warm-cream wash behind a screen title: the sunrise photo fades into the app's cream
 * background and melts into the sheet below, so the title stays readable without a cold white box. Fills the parent's full width; draw it as the parent's first child.
 */
export const HeaderGlow: React.FC<HeaderGlowProps> = ({ below = 0 }) => {
  const { s } = useDesignScale();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { top: s(-60), bottom: -below }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="headerGlow" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={CREAM_TOP} stopOpacity={0} />
            <Stop offset="0.45" stopColor={CREAM_MID} stopOpacity={0.62} />
            <Stop offset="1" stopColor={CREAM_BOTTOM} stopOpacity={0.96} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#headerGlow)" />
      </Svg>
    </View>
  );
};
