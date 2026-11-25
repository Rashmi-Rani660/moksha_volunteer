import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

interface IconProps {
  size: number;
  color: string;
}

const stroke = (color: string, width = 2) =>
  ({
    stroke: color,
    strokeWidth: width,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    fill: 'none',
  } as const);

export const HeadsetIcon: React.FC<IconProps> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 14v-2a8 8 0 0 1 16 0v2" {...stroke(color)} />
    <Rect x="2.5" y="13" width="4" height="6" rx="1.6" fill={color} />
    <Rect x="17.5" y="13" width="4" height="6" rx="1.6" fill={color} />
    <Path d="M19.5 19c0 1.8-1.6 2.6-4.5 2.6" {...stroke(color)} />
  </Svg>
);

export const WhatsAppIcon: React.FC<IconProps> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 21l1.4-4.9A9 9 0 1 1 8 19.7L3 21z"
      {...stroke(color, 1.9)}
    />
    <Path
      d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-.8.8c-1-.4-1.9-1.3-2.3-2.3l.8-.8-1-2L9 8.5z"
      fill={color}
    />
  </Svg>
);

export const PersonHeadsetIcon: React.FC<IconProps> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="9" r="3.4" {...stroke(color)} />
    <Path d="M5.5 20a6.5 6.5 0 0 1 13 0" {...stroke(color)} />
    <Path d="M5 9a7 7 0 0 1 14 0" {...stroke(color)} />
  </Svg>
);

export const RupeeCircleIcon: React.FC<IconProps> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" {...stroke(color)} />
    <Path d="M8 7.5h8M8 11h8M9 7.5c3.5 0 4.5 3.5 0 3.5l4.5 5" {...stroke(color)} />
  </Svg>
);

export const ChatBubbleIcon: React.FC<IconProps> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" {...stroke(color)} />
  </Svg>
);
