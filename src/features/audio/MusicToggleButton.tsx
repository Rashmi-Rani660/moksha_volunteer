import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useDesignScale } from '../../theme/responsive';
import { useBackgroundMusic } from './BackgroundMusicContext';

interface MusicToggleButtonProps {
  /** Distance from the top edge, in px on the mock-up. */
  top: number;
  /** Distance from the right edge, in px on the mock-up. */
  right: number;
  /** Icon colour; use a light colour over dark backgrounds. */
  color?: string;
}

/** Round speaker button that switches the background music on and off. */
export const MusicToggleButton: React.FC<MusicToggleButtonProps> = ({
  top,
  right,
  color = '#082855',
}) => {
  const { s } = useDesignScale();
  const { enabled, toggle } = useBackgroundMusic();
  const size = s(60);

  return (
    <TouchableOpacity
      onPress={toggle}
      activeOpacity={0.8}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      accessibilityRole="switch"
      accessibilityState={{ checked: enabled }}
      accessibilityLabel={enabled ? 'Turn music off' : 'Turn music on'}
      style={[
        styles.button,
        { top: s(top), right: s(right), width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      <Svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none">
        <Path
          d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"
          fill={color}
          stroke={color}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        {enabled ? (
          <Path
            d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        ) : (
          <Path d="M16 9.5l5 5M21 9.5l-5 5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        )}
      </Svg>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    zIndex: 1000,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    shadowColor: '#082855',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
});
