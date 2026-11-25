import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { GreetingIdentity } from './GreetingIdentity';
import { useDesignScale } from '../../theme/responsive';

/**
 * "Namo Gange Namaskar" with the staff name, department and designation, on a soft white glow.
 * Same block as the My Tasks header, shared by Schedule, Notifications and Profile.
 */
interface GreetingBlockProps {
  /** Only the "Namo Gange Namaskar" line, without the name, department and designation. */
  greetingOnly?: boolean;
}

export const GreetingBlock: React.FC<GreetingBlockProps> = ({
  greetingOnly = false,
}) => {
  const { s } = useDesignScale();

  return (
    <View style={{ marginTop: s(46) }}>
      {/* White glow: the photo fades to white behind the greeting and melts into the sheet */}
      <View
        style={[StyleSheet.absoluteFill, { top: s(-60) }]}
        pointerEvents="none"
      >
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="screenGreetingGlow" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
              <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0.55} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.93} />
            </LinearGradient>
          </Defs>
          <Rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="url(#screenGreetingGlow)"
          />
        </Svg>
      </View>

      <View style={[styles.block, { paddingHorizontal: s(22), paddingBottom: s(10) }, greetingOnly && { top: s(-32) }]}>
        <GreetingIdentity greetingOnly={greetingOnly} withIcons />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  block: {
    alignItems: 'stretch',
  },
});
