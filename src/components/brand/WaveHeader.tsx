import React from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

const VIEWBOX_WIDTH = 390;
const VIEWBOX_HEIGHT = 105;

/** Navy swoosh with dual gold edge across the top-left corner matching reference UI. */
export const WaveHeader: React.FC = () => {
  const { width } = useWindowDimensions();
  const height = (VIEWBOX_HEIGHT * width) / VIEWBOX_WIDTH;

  return (
    <Svg
      width={width}
      height={height}
      viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
      style={styles.header}
      pointerEvents="none"
    >
      <Defs>
        <LinearGradient id="headerNavy" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#061833" />
          <Stop offset="0.6" stopColor="#0B2B56" />
          <Stop offset="1" stopColor="#123B75" />
        </LinearGradient>
        <LinearGradient id="headerGold" x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0" stopColor="#A57116" />
          <Stop offset="0.5" stopColor="#F5CE68" />
          <Stop offset="1" stopColor="#D9A128" />
        </LinearGradient>
      </Defs>

      {/* Main Navy Swoosh */}
      <Path d="M0 0 H185 C 135 38 65 68 0 84 Z" fill="url(#headerNavy)" />

      {/* Primary Gold Border Ribbon */}
      <Path
        d="M185 0 C 135 38 65 68 0 84"
        stroke="url(#headerGold)"
        strokeWidth={4}
        fill="none"
      />

      {/* Secondary Thin Parallel Gold Accent Line */}
      <Path
        d="M194 0 C 142 43 72 75 0 92"
        stroke="url(#headerGold)"
        strokeWidth={1.4}
        strokeOpacity={0.8}
        fill="none"
      />
    </Svg>
  );
};

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});

