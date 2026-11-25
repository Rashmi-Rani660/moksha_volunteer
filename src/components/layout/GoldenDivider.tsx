import React from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useDesignScale } from '../../theme/responsive';

/** Thin golden line between the greeting and the white sheet, as on My Tasks. */
export const GoldenDivider: React.FC = () => {
  const { s } = useDesignScale();

  return (
    <View
      pointerEvents="none"
      style={{ height: s(5), marginHorizontal: s(22), borderRadius: s(3), overflow: 'hidden' }}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="goldenDivider" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#B98625" stopOpacity={0.55} />
            <Stop offset="0.12" stopColor="#B98625" stopOpacity={1} />
            <Stop offset="0.5" stopColor="#E9B93C" stopOpacity={1} />
            <Stop offset="0.88" stopColor="#B98625" stopOpacity={1} />
            <Stop offset="1" stopColor="#B98625" stopOpacity={0.55} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#goldenDivider)" />
      </Svg>
    </View>
  );
};
