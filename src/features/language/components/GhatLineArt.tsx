import React from 'react';
import Svg, { Circle, Line, Path } from 'react-native-svg';

interface GhatLineArtProps {
  color: string;
  width: number;
  height: number;
}

/** Outline sketch of the ghat temples and a few birds, drawn along the bottom of the language cards. */
export const GhatLineArt: React.FC<GhatLineArtProps> = ({ color, width, height }) => {
  const stroke = { stroke: color, strokeWidth: 1.4, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

  return (
    <Svg width={width} height={height} viewBox="0 0 260 100">
      {/* river bank */}
      <Line x1="4" y1="92" x2="256" y2="92" {...stroke} />
      <Path d="M8 92 L40 89 L70 88" {...stroke} />

      {/* low buildings on the left */}
      <Path d="M12 88 V78 H58 V88" {...stroke} />
      <Path d="M20 88 V82 Q24 77 28 82 V88 M36 88 V82 Q40 77 44 82 V88" {...stroke} />

      {/* temple towers */}
      <Path d="M92 90 V72 Q105 40 118 72 V90" {...stroke} />
      <Line x1="105" y1="46" x2="105" y2="36" {...stroke} />
      <Path d="M126 90 V62 Q150 8 174 62 V90" {...stroke} />
      <Path d="M138 90 V68 Q150 36 162 68 V90" {...stroke} />
      <Line x1="150" y1="22" x2="150" y2="8" {...stroke} />
      <Circle cx="150" cy="6" r="2" {...stroke} />
      <Path d="M184 90 V66 Q204 24 224 66 V90" {...stroke} />
      <Line x1="204" y1="38" x2="204" y2="26" {...stroke} />
      <Path d="M230 90 V74 Q240 52 250 74 V90" {...stroke} />

      {/* birds */}
      <Path d="M24 40 q5 -6 10 0 q5 -6 10 0" {...stroke} />
      <Path d="M52 54 q4 -5 8 0 q4 -5 8 0" {...stroke} />
      <Path d="M196 14 q4 -5 8 0 q4 -5 8 0" {...stroke} />
    </Svg>
  );
};
