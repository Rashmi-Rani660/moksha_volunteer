import React from 'react';
import Svg, { ClipPath, Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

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

export const PersonIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Circle cx="12" cy="8" r="4" {...stroke(color)} />
    <Path d="M4.5 21v-1.5a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5V21" {...stroke(color)} />
  </Frame>
);

export const BriefcaseIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Rect x="3" y="7" width="18" height="13" rx="2" {...stroke(color)} />
    <Path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18" {...stroke(color)} />
  </Frame>
);

export const ShieldCheckIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z" fill={color} stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
    <Path d="M8.5 12l2.5 2.5L16 9.5" {...stroke('#FFFFFF', 2.2)} />
  </Frame>
);

export const GearIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="3" {...stroke(color, 1.8)} />
    <Path
      d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"
      {...stroke(color, 1.6)}
    />
  </Frame>
);

export const BellOutlineIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" {...stroke(color)} />
  </Frame>
);

export const MusicIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path d="M9 18V5l11-2v13" {...stroke(color)} />
    <Circle cx="6" cy="18" r="3" {...stroke(color)} />
    <Circle cx="17" cy="16" r="3" {...stroke(color)} />
  </Frame>
);

export const LockIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Rect x="5" y="11" width="14" height="10" rx="2" {...stroke(color)} />
    <Path d="M8 11V7a4 4 0 0 1 8 0v4" {...stroke(color)} />
  </Frame>
);

export const HelpIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="10" {...stroke(color)} />
    <Path d="M9.5 9.2a2.6 2.6 0 0 1 5 .6c0 1.7-2.5 2.2-2.5 3.8" {...stroke(color)} />
    <Circle cx="12" cy="17.2" r="0.9" fill={color} />
  </Frame>
);

export const InfoIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="10" {...stroke(color)} />
    <Path d="M12 11v5.5" {...stroke(color)} />
    <Circle cx="12" cy="7.6" r="1" fill={color} />
  </Frame>
);

export const LogoutIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" {...stroke(color)} />
  </Frame>
);

export const BuildingIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Rect x="5" y="3" width="14" height="18" rx="1.5" {...stroke(color)} />
    <Path d="M9 8h2M13 8h2M9 12h2M13 12h2M10 21v-4h4v4" {...stroke(color)} />
  </Frame>
);

export const PhoneIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Path
      d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"
      {...stroke(color, 1.8)}
    />
  </Frame>
);

export const MailIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Rect x="3" y="5" width="18" height="14" rx="2" {...stroke(color, 1.8)} />
    <Path d="M3 7l9 6 9-6" {...stroke(color, 1.8)} />
  </Frame>
);

export const ClipboardCheckIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Rect x="4.5" y="4" width="15" height="17" rx="2.5" fill={color} />
    <Rect x="8.5" y="2.5" width="7" height="3.6" rx="1.2" fill="#FFFFFF" stroke={color} strokeWidth={1.4} />
    <Path d="M8.5 13.5l2.5 2.5 4.5-5" {...stroke('#FFFFFF', 2.2)} />
  </Frame>
);

/** Stand-in profile picture until the staff member uploads one: a smiling man in a navy blazer and gold tie. */
export const DefaultAvatar: React.FC<{ size: number }> = ({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100">
    <Defs>
      <LinearGradient id="avBg" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#EAF1FC" />
        <Stop offset="1" stopColor="#C9DBF4" />
      </LinearGradient>
      <LinearGradient id="avSkin" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor="#EDBC95" />
        <Stop offset="1" stopColor="#D79F77" />
      </LinearGradient>
      <LinearGradient id="avSuit" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#16396F" />
        <Stop offset="1" stopColor="#0A2551" />
      </LinearGradient>
      <ClipPath id="avClip">
        <Circle cx="50" cy="50" r="50" />
      </ClipPath>
    </Defs>
    <G clipPath="url(#avClip)">
      <Rect width="100" height="100" fill="url(#avBg)" />
      <Path d="M6 100c1-20 14-29 31-32h26c17 3 30 12 31 32z" fill="url(#avSuit)" />
      <Path d="M38 68l12 18 12-18-6-5H44z" fill="#FFFFFF" />
      <Path d="M38 68l7-6 5 9zM62 68l-7-6-5 9z" fill="#F1F5FB" stroke="#D5DEEC" strokeWidth={0.4} />
      <Path d="M47.6 70.5h4.8l1.6 4-4 15-4-15z" fill="#D9A93A" />
      <Path d="M47.6 70.5h4.8l-.8 2.6h-3.2z" fill="#B98625" />
      <Path d="M37 68l-11 6 12 26 6-17zM63 68l11 6-12 26-6-17z" fill="#0D2B5C" />
      <Path d="M42 54h16v13c0 4-4 7-8 7s-8-3-8-7z" fill="#C48B63" />
      <Path d="M42 62c5 4 11 4 16 0v-3H42z" fill="#B27B55" opacity={0.55} />
      <Ellipse cx="32.6" cy="42" rx="3" ry="4.4" fill="#D29A72" />
      <Ellipse cx="67.4" cy="42" rx="3" ry="4.4" fill="#D29A72" />
      <Path d="M34 38c0-13 7-22 16-22s16 9 16 22c0 14-7 22-16 22s-16-8-16-22z" fill="url(#avSkin)" />
      <Path d="M33.2 39c-1.8-15 6-24 17-24 11 0 18.6 8 16.6 24-1.2-6-3-9.5-5.5-11.5-4 2.4-10 3.4-14.8 2-4-1.2-6.4-.4-8 1.6-1.3 1.5-2.5 4.6-5.3 7.9z" fill="#1E1612" />
      <Path d="M40 22c5-3 12-3.4 18 0" stroke="#3A2C24" strokeWidth={0.8} fill="none" strokeLinecap="round" opacity={0.7} />
      <Path d="M38.5 36.5c2.2-1.6 5-1.6 7 0M54.5 36.5c2-1.6 4.8-1.6 7 0" stroke="#2A1D16" strokeWidth={1.5} fill="none" strokeLinecap="round" />
      <Ellipse cx="42.2" cy="41" rx="2.7" ry="1.8" fill="#FFFFFF" />
      <Ellipse cx="57.8" cy="41" rx="2.7" ry="1.8" fill="#FFFFFF" />
      <Circle cx="42.4" cy="41" r="1.3" fill="#3B2A20" />
      <Circle cx="57.6" cy="41" r="1.3" fill="#3B2A20" />
      <Circle cx="42.8" cy="40.5" r="0.4" fill="#FFFFFF" />
      <Circle cx="58" cy="40.5" r="0.4" fill="#FFFFFF" />
      <Path d="M50 42c-1 3-2.6 5-2.8 6.2.8.9 3.4 1 5.6 0-.2-1.2-1.8-3.2-2.8-6.2z" fill="#C98F66" opacity={0.45} />
      <Path d="M47.6 48.4c1.4.9 3.4.9 4.8 0" stroke="#B57A55" strokeWidth={0.9} fill="none" strokeLinecap="round" />
      <Path d="M43.5 53.2c4 3.6 9 3.6 13 0-.4 3.4-3.2 5.6-6.5 5.6s-6.1-2.2-6.5-5.6z" fill="#FFFFFF" stroke="#9C5F44" strokeWidth={0.8} strokeLinejoin="round" />
      <Circle cx="39" cy="50" r="3.2" fill="#E59A80" opacity={0.28} />
      <Circle cx="61" cy="50" r="3.2" fill="#E59A80" opacity={0.28} />
    </G>
  </Svg>
);

export const GlobeIcon: React.FC<IconProps> = ({ size, color }) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="10" {...stroke(color)} />
    <Path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" {...stroke(color, 1.8)} />
  </Frame>
);
