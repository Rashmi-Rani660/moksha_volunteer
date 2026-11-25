import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useDesignScale } from '../../theme/responsive';

const VIEWBOX_WIDTH = 741;
const VIEWBOX_HEIGHT = 245;
/** The footer starts 15 units above its first gold crest so the stroke is never clipped. */
const VIEWBOX_TOP = -15;

/** Gold edge of the wave: a crest on the left, a valley in the middle and a rise on the right. */
const WAVE_EDGE =
  'M0 35 C 40 22 70 11 105 11 C 190 11 250 45 330 70 C 400 92 470 92 540 72 C 620 50 690 22 741 13';

/** Height of the footer on screen, so screens can anchor content just above it. */
export const useWaveFooterHeight = () => {
  const { width } = useDesignScale();
  return (VIEWBOX_HEIGHT * width) / VIEWBOX_WIDTH;
};

/** Navy river-wave with gold edges that closes off the bottom of the screen. */
export const WaveFooter: React.FC = () => {
  const { width } = useDesignScale();
  const height = useWaveFooterHeight();

  return (
    <Svg
      width={width}
      height={height}
      viewBox={`0 ${VIEWBOX_TOP} ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
      style={styles.footer}
      pointerEvents="none"
    >
      <Defs>
        <LinearGradient id="footerNavy" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0F4A9A" />
          <Stop offset="0.35" stopColor="#0A2F6E" />
          <Stop offset="1" stopColor="#061B45" />
        </LinearGradient>
        <LinearGradient id="footerGold" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#B98625" />
          <Stop offset="0.14" stopColor="#F7DC85" />
          <Stop offset="0.4" stopColor="#D9A93A" />
          <Stop offset="0.7" stopColor="#C9962B" />
          <Stop offset="0.92" stopColor="#F7DC85" />
          <Stop offset="1" stopColor="#E4B650" />
        </LinearGradient>
        <LinearGradient id="footerWater" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#9ADBF8" />
          <Stop offset="1" stopColor="#4FA9E6" />
        </LinearGradient>
      </Defs>

      {/* Pale-blue water peeking above the navy in the valley */}
      <Path
        d="M180 120 C 240 80 320 38 420 32 C 500 28 570 58 640 96 L640 140 L180 140 Z"
        fill="url(#footerWater)"
        fillOpacity={0.8}
      />
      <Path
        d="M250 104 C 320 64 390 46 450 48 C 520 50 580 72 625 98 L625 140 L250 140 Z"
        fill="#CDEBFB"
        fillOpacity={0.7}
      />

      <Path d={`${WAVE_EDGE} L741 230 L0 230 Z`} fill="url(#footerNavy)" />
      <Path d={WAVE_EDGE} stroke="url(#footerGold)" strokeWidth={6} fill="none" />
      <Path
        d="M0 56 C 40 43 75 32 110 32 C 195 32 255 66 335 90 C 405 112 470 112 540 92 C 620 70 695 42 741 33"
        stroke="url(#footerGold)"
        strokeWidth={1.6}
        strokeOpacity={0.7}
        fill="none"
      />
    </Svg>
  );
};

const styles = StyleSheet.create({
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
  },
});
