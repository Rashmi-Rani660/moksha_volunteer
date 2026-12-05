import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface IconProps {
  size: number;
  color?: string;
}

const HANDSET =
  'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z';

/** Filled handset: accept / start a call */
export const HandsetIcon: React.FC<IconProps> = ({ size, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d={HANDSET} fill={color} />
  </Svg>
);

/** Handset turned down: end / reject a call */
export const EndCallIcon: React.FC<IconProps> = ({ size, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d={HANDSET} fill={color} transform="rotate(135 12 12)" />
  </Svg>
);

/** Outline handset for list rows and buttons on light backgrounds */
export const HandsetOutlineIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d={HANDSET} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/** Clock with a back arrow: call history */
export const CallHistoryIcon: React.FC<IconProps> = ({ size, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M3 4v4h4M12 7.5V12l3 2" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
