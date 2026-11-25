import React from 'react';
import Svg, { Circle, Line, Path, Polygon, Polyline, Rect } from 'react-native-svg';

interface IconProps {
  size: number;
  color?: string;
}

const NAVY = '#082855';

const stroke = (color: string, width = 2) =>
  ({
    stroke: color,
    strokeWidth: width,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    fill: 'none',
  } as const);

export const PhoneIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
      {...stroke(color, 2)}
    />
  </Svg>
);

export const UploadIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" {...stroke(color, 2)} />
    <Polyline points="17 8 12 3 7 8" {...stroke(color, 2)} />
    <Line x1="12" y1="3" x2="12" y2="15" {...stroke(color, 2)} />
  </Svg>
);

export const DownloadIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" {...stroke(color, 2)} />
    <Polyline points="7 10 12 15 17 10" {...stroke(color, 2)} />
    <Line x1="12" y1="15" x2="12" y2="3" {...stroke(color, 2)} />
  </Svg>
);

export const PencilIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" {...stroke(color, 2)} />
  </Svg>
);

export const SaveIcon: React.FC<IconProps> = ({ size, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" {...stroke(color, 2)} />
    <Polyline points="17 21 17 13 7 13 7 21" {...stroke(color, 2)} />
    <Polyline points="7 3 7 8 15 8" {...stroke(color, 2)} />
  </Svg>
);

export const StarIcon: React.FC<IconProps & { filled?: boolean }> = ({
  size,
  color = '#F5A623',
  filled = true,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon
      points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
      {...stroke(color, 1.6)}
      fill={filled ? color : 'none'}
    />
  </Svg>
);

/** Round outline with a tick, for buttons on a dark background. */
export const CheckOutlineIcon: React.FC<IconProps> = ({ size, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" {...stroke(color, 2)} />
    <Polyline points="7.5 12.5 10.5 15.5 16.5 9" {...stroke(color, 2.2)} />
  </Svg>
);

export const SendIcon: React.FC<IconProps> = ({ size, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Line x1="22" y1="2" x2="11" y2="13" {...stroke(color, 2)} />
    <Polygon points="22 2 15 22 11 13 2 9 22 2" {...stroke(color, 2)} />
  </Svg>
);

export const ShareIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="18" cy="5" r="3" {...stroke(color, 2)} />
    <Circle cx="6" cy="12" r="3" {...stroke(color, 2)} />
    <Circle cx="18" cy="19" r="3" {...stroke(color, 2)} />
    <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" {...stroke(color, 2)} />
    <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" {...stroke(color, 2)} />
  </Svg>
);

export const NavigationIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon points="3 11 22 2 13 21 11 13 3 11" {...stroke(color, 2)} />
  </Svg>
);

export const InfoIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" {...stroke(color, 2)} />
    <Line x1="12" y1="16" x2="12" y2="12" {...stroke(color, 2)} />
    <Line x1="12" y1="8" x2="12.01" y2="8" {...stroke(color, 2.4)} />
  </Svg>
);

export const MapIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" {...stroke(color, 2)} />
    <Line x1="8" y1="2" x2="8" y2="18" {...stroke(color, 2)} />
    <Line x1="16" y1="6" x2="16" y2="22" {...stroke(color, 2)} />
  </Svg>
);

export const UserIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" {...stroke(color, 2)} />
    <Circle cx="12" cy="7" r="4" {...stroke(color, 2)} />
  </Svg>
);

export const BoxIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"
      {...stroke(color, 2)}
    />
    <Polyline points="3.27 6.96 12 12.01 20.73 6.96" {...stroke(color, 2)} />
    <Line x1="12" y1="22.08" x2="12" y2="12" {...stroke(color, 2)} />
  </Svg>
);

export const TrophyIcon: React.FC<IconProps> = ({ size, color = '#1B7F3B' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" {...stroke(color, 2)} />
    <Path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" {...stroke(color, 2)} />
    <Path d="M4 22h16" {...stroke(color, 2)} />
    <Path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" {...stroke(color, 2)} />
    <Path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" {...stroke(color, 2)} />
    <Path d="M18 2H6v7a6 6 0 0 0 12 0V2z" {...stroke(color, 2)} />
  </Svg>
);

export const TruckIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="1" y="4" width="15" height="12" rx="1.5" {...stroke(color, 2)} />
    <Polygon points="16 8 20 8 23 11 23 16 16 16 16 8" {...stroke(color, 2)} />
    <Circle cx="5.5" cy="18.5" r="2.3" {...stroke(color, 2)} />
    <Circle cx="18.5" cy="18.5" r="2.3" {...stroke(color, 2)} />
  </Svg>
);

export const TempleIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 21h18M5 21V11l7-6 7 6v10M9 21v-5h6v5M12 5V2" {...stroke(color, 2)} />
  </Svg>
);

export const HandshakeIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="m11 17 2 2a1 1 0 1 0 3-3" {...stroke(color, 1.8)} />
    <Path
      d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"
      {...stroke(color, 1.8)}
    />
    <Path d="m21 3 1 11h-2" {...stroke(color, 1.8)} />
    <Path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" {...stroke(color, 1.8)} />
    <Path d="M3 4h8" {...stroke(color, 1.8)} />
  </Svg>
);

/** Small illustration of the mortuary van. */
export const VanIllustration: React.FC<{ width: number; height: number }> = ({ width, height }) => (
  <Svg width={width} height={height} viewBox="0 0 160 100">
    <Rect x="0" y="0" width="160" height="100" fill="#EAF2FA" />
    <Rect x="0" y="82" width="160" height="18" fill="#C9D6E6" />
    <Path d="M14 74V38a8 8 0 0 1 8-8h72l26 22h14a8 8 0 0 1 8 8v14z" fill="#FFFFFF" stroke="#9FB1CC" strokeWidth={2} />
    <Path d="M96 36l18 16h-18z" fill="#BFE0F5" />
    <Rect x="24" y="42" width="60" height="9" fill="#1B7F3B" />
    <Rect x="24" y="53" width="60" height="4" fill="#D9A93A" />
    <Circle cx="44" cy="78" r="11" fill="#2B3A4F" />
    <Circle cx="44" cy="78" r="5" fill="#C9D6E6" />
    <Circle cx="118" cy="78" r="11" fill="#2B3A4F" />
    <Circle cx="118" cy="78" r="5" fill="#C9D6E6" />
  </Svg>
);

/** Small illustration of the cremation ghat at sunrise. */
export const GhatIllustration: React.FC<{ width: number; height: number }> = ({ width, height }) => (
  <Svg width={width} height={height} viewBox="0 0 160 100">
    <Rect x="0" y="0" width="160" height="100" fill="#F8D9A6" />
    <Circle cx="118" cy="30" r="14" fill="#FFF1C9" />
    <Path d="M0 68h160v32H0z" fill="#6FA8D6" />
    <Path d="M16 68V44l8-10 8 10v24zM44 68V40l10-14 10 14v28zM76 68V48l8-8 8 8v20zM104 68V36l12-16 12 16v32z" fill="#B8761F" />
    <Path d="M0 68h160" stroke={NAVY} strokeWidth={1} opacity={0.2} />
  </Svg>
);

/** Plain map-style preview with a route, since no map SDK is bundled yet. */
export const MapPreview: React.FC<{ height: number }> = ({ height }) => (
  <Svg width="100%" height={height} viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice">
    <Rect width="300" height="180" fill="#E8EEF4" />
    <Path d="M220 0h80v180h-70c-20-40-30-80-10-180z" fill="#BFD9F2" />
    <Path d="M0 120L120 90 300 60M60 0l30 180M150 0l-20 180" stroke="#FFFFFF" strokeWidth={9} fill="none" />
    <Path d="M0 40L300 130" stroke="#F6E7B8" strokeWidth={6} fill="none" />
    <Polyline points="55,120 105,112 130,92 235,92 250,40" stroke="#1E56A0" strokeWidth={4} fill="none" strokeLinejoin="round" />
    <Circle cx="55" cy="120" r="14" fill="#1E56A0" opacity={0.18} />
    <Circle cx="55" cy="120" r="7" fill="#1E56A0" stroke="#FFFFFF" strokeWidth={2} />
    <Rect x="95" y="98" width="26" height="14" rx="3" fill="#FFFFFF" stroke="#1B7F3B" strokeWidth={2} />
    <Path d="M250 18a12 12 0 0 1 12 12c0 9-12 22-12 22s-12-13-12-22a12 12 0 0 1 12-12z" fill="#E53935" />
    <Circle cx="250" cy="30" r="4.5" fill="#FFFFFF" />
  </Svg>
);

export const FlameIcon: React.FC<IconProps> = ({ size, color = '#1B7F3B' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2.5c.8 3.6-3.4 5.4-3.4 9.6a3.9 3.9 0 0 0 7.8 0c0-1.9-.9-3.1-1.9-4.1 0 1.8-.8 2.8-1.7 3.2.9-2.9.2-6.2-.8-8.7z"
      {...stroke(color, 1.8)}
    />
    <Path d="M5 21.5h14" {...stroke(color, 1.8)} />
  </Svg>
);

/** A document under a magnifying glass, for the "under review" card. */
export const ReviewIllustration: React.FC<{ width: number; height: number }> = ({ width, height }) => (
  <Svg width={width} height={height} viewBox="0 0 120 110">
    <Path d="M8 78c14-4 18-24 12-44-8 10-14 28-12 44zM112 78c-14-4-18-24-12-44 8 10 14 28 12 44z" fill="#DCE9F8" />
    <Rect x="30" y="8" width="58" height="76" rx="8" fill="#BFD6F4" />
    <Rect x="36" y="14" width="46" height="64" rx="5" fill="#FFFFFF" />
    <Circle cx="46" cy="28" r="4" fill="#6FA0E6" />
    <Rect x="54" y="25" width="22" height="6" rx="3" fill="#BFD6F4" />
    <Circle cx="46" cy="44" r="4" fill="#6FA0E6" />
    <Rect x="54" y="41" width="22" height="6" rx="3" fill="#BFD6F4" />
    <Circle cx="46" cy="60" r="4" fill="#6FA0E6" />
    <Rect x="54" y="57" width="18" height="6" rx="3" fill="#BFD6F4" />
    <Circle cx="78" cy="68" r="16" fill="#E8F1FC" stroke="#1E56A0" strokeWidth={5} />
    <Line x1="90" y1="80" x2="104" y2="94" stroke="#1E56A0" strokeWidth={7} strokeLinecap="round" />
  </Svg>
);

export const BellIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" {...stroke(color, 2)} />
  </Svg>
);
