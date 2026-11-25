import React from 'react';
import { Animated, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { typography } from '../../../theme/typography';

interface SplashLoaderProps {
  /** 0 → 1 */
  progress: Animated.Value;
}

/** Gold progress bar with bilingual "Loading... | लोड हो रहा है..." caption matching UI mock. */
export const SplashLoader: React.FC<SplashLoaderProps> = ({ progress }) => {
  const { width } = useWindowDimensions();
  const scale = Math.min(Math.max(width / 390, 0.88), 1.15);
  const trackWidth = Math.round(164 * scale);
  const trackHeight = Math.round(9 * scale);

  // Pixel widths (not percentages) so the Svg inside never has to resize while it animates.
  const fillWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, trackWidth],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.track,
          { width: trackWidth, height: trackHeight, borderRadius: trackHeight / 2 },
        ]}
        accessibilityRole="progressbar"
        accessibilityLabel="Loading"
      >
        <Animated.View
          style={[
            styles.fill,
            { width: fillWidth, borderRadius: trackHeight / 2 },
          ]}
        >
          {/* Full-size gradient revealed from the left as the fill grows */}
          <Svg width={trackWidth} height={trackHeight}>
            <Defs>
              <LinearGradient id="loaderGold" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0%" stopColor="#DF9626" />
                <Stop offset="50%" stopColor="#F5C95D" />
                <Stop offset="100%" stopColor="#F8DB82" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width={trackWidth} height={trackHeight} fill="url(#loaderGold)" />
          </Svg>
        </Animated.View>
      </View>

      <Text
        allowFontScaling={false}
        style={[styles.captionText, { fontSize: Math.round(12.2 * scale) }]}
      >
        Loading...  |  लोड हो रहा है...
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  track: {
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.42)',
    borderColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1.2,
  },
  fill: {
    height: '100%',
    overflow: 'hidden',
  },
  captionText: {
    fontFamily: typography.fonts.medium,
    color: '#FFFFFF',
    marginTop: 10,
    letterSpacing: 0.25,
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});

