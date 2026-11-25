import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

interface ValueIconProps {
  width: number;
  height: number;
  color?: string;
}

const GOLD = '#B98625';

const strokeProps = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Gold line icon: heart held above an open hand (सेवा / Service). */
export const ServiceIcon: React.FC<ValueIconProps> = ({ width, height, color = GOLD }) => (
  <Svg width={width} height={height} viewBox="1.5 2 45 40">
    <Path
      d="M24 20.5C15 13.5 13 8.5 17 5.5C20.2 3.4 23 5.2 24 8C25 5.2 27.8 3.4 31 5.5C35 8.5 33 13.5 24 20.5Z"
      stroke={color}
      strokeWidth={2.2}
      {...strokeProps}
    />
    <Path
      d="M3.5 29L9 27.5L12.2 38.5L6.8 40Z"
      stroke={color}
      strokeWidth={2.2}
      {...strokeProps}
    />
    <Path
      d="M12 30.5C15.5 28.5 19 29.2 22.5 30.4L29.5 30.4C32 30.4 32 33.8 29.5 33.8L23 33.8"
      stroke={color}
      strokeWidth={2.2}
      {...strokeProps}
    />
    <Path
      d="M12.6 36.8L21.5 39.4C25.5 40.4 29.5 39 35 34.2L42 28.2C44 26.6 42 24.4 40 26L33 31.2"
      stroke={color}
      strokeWidth={2.2}
      {...strokeProps}
    />
  </Svg>
);

/** Gold line icon: a group of three people (सम्मान / Respect). */
export const RespectIcon: React.FC<ValueIconProps> = ({ width, height, color = GOLD }) => (
  <Svg width={width} height={height} viewBox="0.5 1.5 47 34">
    <Circle cx={24} cy={7.5} r={4.8} stroke={color} strokeWidth={2.2} {...strokeProps} />
    <Circle cx={9} cy={15.5} r={4} stroke={color} strokeWidth={2.2} {...strokeProps} />
    <Circle cx={39} cy={15.5} r={4} stroke={color} strokeWidth={2.2} {...strokeProps} />
    <Path
      d="M15 34C15 25 19 20.5 24 20.5C29 20.5 33 25 33 34Z"
      stroke={color}
      strokeWidth={2.2}
      {...strokeProps}
    />
    <Path
      d="M2 32C2 26 5 23 9 23C10.6 23 12 23.4 13.2 24.2"
      stroke={color}
      strokeWidth={2.2}
      {...strokeProps}
    />
    <Path
      d="M46 32C46 26 43 23 39 23C37.4 23 36 23.4 34.8 24.2"
      stroke={color}
      strokeWidth={2.2}
      {...strokeProps}
    />
  </Svg>
);

/** Gold line icon: shield with a check mark (सहयोग / Support). */
export const SupportIcon: React.FC<ValueIconProps> = ({ width, height, color = GOLD }) => (
  <Svg width={width} height={height} viewBox="3 1 34 42">
    <Path
      d="M20 2.5L35 8V21C35 31 28.5 38 20 41.5C11.5 38 5 31 5 21V8Z"
      stroke={color}
      strokeWidth={2.2}
      {...strokeProps}
    />
    <Path
      d="M20 6.8L31.2 11V21C31.2 28.6 26.4 34.2 20 36.8C13.6 34.2 8.8 28.6 8.8 21V11Z"
      stroke={color}
      strokeWidth={1.2}
      {...strokeProps}
    />
    <Path
      d="M13.5 21L18.5 26L27 16.5"
      stroke={color}
      strokeWidth={2.6}
      {...strokeProps}
    />
  </Svg>
);
