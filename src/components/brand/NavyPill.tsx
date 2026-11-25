import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../../theme/colors';

interface NavyPillProps extends ViewProps {
  height: number;
  borderWidth?: number;
  /** Corner radius; defaults to fully rounded. */
  radius?: number;
}

/** Fully rounded navy gradient container with a gold outline. */
export const NavyPill: React.FC<NavyPillProps> = ({
  height,
  borderWidth = 2,
  radius,
  style,
  children,
  ...rest
}) => {
  return (
    <View
      style={[
        styles.pill,
        { height, borderRadius: radius ?? height / 2, borderWidth },
        style,
      ]}
      pointerEvents="none"
      {...rest}
    >
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="pillFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.brand.navyLight} />
            <Stop offset="0.5" stopColor={colors.brand.navyMid} />
            <Stop offset="1" stopColor={colors.brand.navyDeep} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#pillFill)" />
      </Svg>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.navyMid,
    borderColor: colors.brand.gold,
    elevation: 6,
    shadowColor: colors.brand.navyDeep,
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
});
