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

const Frame: React.FC<{ size: number; children: React.ReactNode }> = ({ size, children }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {children}
  </Svg>
);

export const PaletteIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path
      d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.9 1.5-1.9-.4-1.2.4-2.3 1.7-2.3H17a4 4 0 0 0 4-4c0-5-4-9.8-9-9.8z"
      {...stroke(color)}
    />
    <Circle cx="7.5" cy="11" r="1.1" fill={color} />
    <Circle cx="10" cy="7.2" r="1.1" fill={color} />
    <Circle cx="14.5" cy="7.2" r="1.1" fill={color} />
  </Frame>
);

export const TextSizeIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path d="M3 7V5h11v2M8.5 5v13M6.5 18h4M14 11h7M17.5 11v7M16 18h3" {...stroke(color)} />
  </Frame>
);

export const SunIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="4" {...stroke(color)} />
    <Path
      d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
      {...stroke(color)}
    />
  </Frame>
);

export const MoonIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" {...stroke(color)} />
  </Frame>
);

export const MegaphoneIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path d="M3 10v4a1 1 0 0 0 1 1h3l8 4V5L7 9H4a1 1 0 0 0-1 1z" {...stroke(color)} />
    <Path d="M19 9.5a4 4 0 0 1 0 5" {...stroke(color)} />
  </Frame>
);

export const GridIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Rect x="3" y="3" width="8" height="8" rx="2" fill={color} />
    <Rect x="13" y="3" width="8" height="8" rx="2" fill={color} />
    <Rect x="3" y="13" width="8" height="8" rx="2" fill={color} />
    <Rect x="13" y="13" width="8" height="8" rx="2" fill={color} />
  </Frame>
);

export const LocationPinIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" fill={color} />
    <Circle cx="12" cy="10" r="2.6" fill="#FFFFFF" />
  </Frame>
);

export const DownloadIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path d="M12 3v12M7 10.5l5 5 5-5M4 20h16" {...stroke(color)} />
  </Frame>
);

export const BellIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path
      d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"
      {...stroke(color)}
    />
  </Frame>
);

export const AlertFilledIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="10" fill={color} />
    <Path d="M12 7v6" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" />
    <Circle cx="12" cy="16.8" r="1.3" fill="#FFFFFF" />
  </Frame>
);

export const CheckFilledIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="10" fill={color} />
    <Path d="M7.5 12.4l3 3 6-6.4" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </Frame>
);

export const LockFilledIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Rect x="4.5" y="10.5" width="15" height="11" rx="2.4" fill={color} />
    <Path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" {...stroke(color, 2.2)} />
    <Circle cx="12" cy="16" r="1.5" fill="#FFFFFF" />
  </Frame>
);

export const WalletIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H18a1 1 0 0 1 1 1v2" {...stroke(color)} />
    <Rect x="3" y="7.5" width="18" height="12.5" rx="2.5" fill={color} />
    <Circle cx="16.5" cy="13.8" r="1.4" fill="#FFFFFF" />
  </Frame>
);

export const CrossCircleIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="10" fill={color} />
    <Path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" />
  </Frame>
);

export const HomeOutlineIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path d="M3 11l9-8 9 8M5.5 9.5V20a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9.5" {...stroke(color)} />
  </Frame>
);

export const ReceiptIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2V3z" {...stroke(color)} />
    <Path d="M9 8h6M9 12h6" {...stroke(color)} />
  </Frame>
);
