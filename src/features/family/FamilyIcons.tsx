import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

interface IconProps {
  size: number;
  color?: string;
}

const NAVY = '#082855';
const BLUE_ARROW = '#1E56A0';

const stroke = (color: string, width = 2) =>
  ({
    stroke: color,
    strokeWidth: width,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    fill: 'none',
  } as const);

export const ChevronDownIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 9l6 6 6-6" {...stroke(color, 2.4)} />
  </Svg>
);

/** Case file / clipboard used in the case selector. */
export const CaseIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="5" y="4" width="14" height="17" rx="2" {...stroke(color, 1.8)} />
    <Rect x="9" y="2.5" width="6" height="3.5" rx="1" {...stroke(color, 1.8)} />
    <Path d="M9 11h6M9 15h6" {...stroke(color, 1.8)} />
  </Svg>
);

/** Three people, for the family label and the Family Contacts tile. */
export const FamilyIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="7.5" r="2.8" {...stroke(color, 1.8)} />
    <Circle cx="5.5" cy="9.5" r="2.2" {...stroke(color, 1.8)} />
    <Circle cx="18.5" cy="9.5" r="2.2" {...stroke(color, 1.8)} />
    <Path d="M7.5 19v-1.5a4.5 4.5 0 0 1 9 0V19" {...stroke(color, 1.8)} />
    <Path d="M1.8 18.5v-1a3.4 3.4 0 0 1 3.7-3.3M22.2 18.5v-1a3.4 3.4 0 0 0-3.7-3.3" {...stroke(color, 1.8)} />
  </Svg>
);

export const HeadsetIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 14v-2a8 8 0 0 1 16 0v2" {...stroke(color, 1.9)} />
    <Rect x="2.8" y="13" width="4" height="6" rx="1.6" {...stroke(color, 1.9)} />
    <Rect x="17.2" y="13" width="4" height="6" rx="1.6" {...stroke(color, 1.9)} />
    <Path d="M19.2 19c0 1.7-1.6 2.5-4 2.5h-2" {...stroke(color, 1.9)} />
  </Svg>
);

export const CheckIcon: React.FC<IconProps> = ({ size, color = '#1B7F3B' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 12.5l4.5 4.5L19 7" {...stroke(color, 2.6)} />
  </Svg>
);

/** WhatsApp-style bubble with a handset. */
export const WhatsAppIcon: React.FC<IconProps> = ({ size, color = '#25A244' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2.8a9.1 9.1 0 0 0-7.8 13.8L3 21.2l4.7-1.2A9.1 9.1 0 1 0 12 2.8z"
      {...stroke(color, 1.9)}
    />
    <Path
      d="M9 8.3c.2-.4.5-.4.8-.4l.5.9c.1.2 0 .4-.1.6l-.4.5c.8 1.5 1.9 2.5 3.4 3.2l.5-.6c.2-.2.4-.2.6-.1l1 .5c.2.1.2.3.1.6-.3.9-1.3 1.4-2.2 1.2-2.6-.6-4.6-2.6-5.2-5.1-.1-.6 0-1 .5-1.7z"
      fill={color}
    />
  </Svg>
);

export const StarIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 3l2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 16.9 6.6 19.8l1-6.1L3.2 9.4l6.1-.8z" {...stroke(color, 1.8)} />
  </Svg>
);

export const PencilIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z" {...stroke(color, 1.9)} />
    <Path d="M14.5 6.5l3 3" {...stroke(color, 1.9)} />
  </Svg>
);

export const ClockOutlineIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" {...stroke(color, 1.9)} />
    <Path d="M12 7v5l3 2" {...stroke(color, 1.9)} />
  </Svg>
);

export const DotsIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="5" r="1.8" fill={color} />
    <Circle cx="12" cy="12" r="1.8" fill={color} />
    <Circle cx="12" cy="19" r="1.8" fill={color} />
  </Svg>
);

export const ArrowOutIcon: React.FC<IconProps> = ({ size, color = '#1B7F3B' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M7 17L17 7M9 7h8v8" {...stroke(color, 2.4)} />
  </Svg>
);

export const ArrowInIcon: React.FC<IconProps> = ({ size, color = BLUE_ARROW }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M17 7L7 17M7 9v8h8" {...stroke(color, 2.4)} />
  </Svg>
);

/** Handset with a red cross, for missed calls. */
export const MissedCallIcon: React.FC<IconProps> = ({ size, color = '#D32F2F' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M21 16.9v2.6a1.8 1.8 0 0 1-2 1.8 17.8 17.8 0 0 1-7.7-2.8 17.5 17.5 0 0 1-5.4-5.4A17.8 17.8 0 0 1 3.100 5.100 1.800 1.800 0 0 1 4.900 3.100h2.600a1.800 1.800 0 0 1 1.800 1.500c.1.900.3 1.700.6 2.500a1.800 1.800 0 0 1-.4 1.900l-1.100 1.100a14.400 14.400 0 0 0 5.400 5.400l1.100-1.100a1.800 1.800 0 0 1 1.900-.4c.8.3 1.600.5 2.500.6a1.800 1.800 0 0 1 1.600 1.800z"
      {...stroke(color, 1.7)}
    />
    <Path d="M15.500 3.500l5 5M20.500 3.500l-5 5" {...stroke(color, 1.9)} />
  </Svg>
);

export const BarsIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 20V10M10 20V4M16 20v-8M22 20H2" {...stroke(color, 2)} />
  </Svg>
);

export const FolderIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" {...stroke(color, 1.8)} />
    <Path d="M3 11h18" {...stroke(color, 1.8)} />
  </Svg>
);

export const PlayCircleIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9.5" {...stroke(color, 1.8)} />
    <Path d="M10 8.5l5.5 3.5-5.5 3.5z" {...stroke(color, 1.8)} />
  </Svg>
);

export const EyeIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M1.500 12S5.500 5 12 5s10.500 7 10.500 7-4 7-10.500 7S1.500 12 1.500 12z" {...stroke(color, 1.9)} />
    <Circle cx="12" cy="12" r="3.200" {...stroke(color, 1.9)} />
  </Svg>
);

export const ShareIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="18" cy="5" r="2.6" {...stroke(color, 1.8)} />
    <Circle cx="6" cy="12" r="2.6" {...stroke(color, 1.8)} />
    <Circle cx="18" cy="19" r="2.6" {...stroke(color, 1.8)} />
    <Path d="M8.300 10.800l7.400-4.300M8.300 13.200l7.400 4.300" {...stroke(color, 1.8)} />
  </Svg>
);

/** Broadcast dot with signal arcs. */
export const LiveIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="2.4" fill={color} />
    <Path d="M7.800 7.800a6 6 0 0 0 0 8.400M16.200 7.800a6 6 0 0 1 0 8.400" {...stroke(color, 1.9)} />
    <Path d="M4.900 4.900a10 10 0 0 0 0 14.200M19.100 4.900a10 10 0 0 1 0 14.200" {...stroke(color, 1.9)} />
  </Svg>
);

export const HeartIcon: React.FC<IconProps & { filled?: boolean }> = ({ size, color = NAVY, filled }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 20.500s-7.500-4.600-9-9.400A5 5 0 0 1 12 6.700a5 5 0 0 1 9 4.400c-1.500 4.800-9 9.400-9 9.400z"
      {...stroke(color, 1.9)}
      fill={filled ? color : 'none'}
    />
  </Svg>
);

export const ThumbUpIcon: React.FC<IconProps> = ({ size, color = BLUE_ARROW }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M7 11v9H4v-9zM7 11l4-7a2 2 0 0 1 2 2v3h5.500a2 2 0 0 1 2 2.300l-1.200 6.500a2 2 0 0 1-2 1.700H7" {...stroke(color, 1.9)} />
  </Svg>
);

export const ArrowShareIcon: React.FC<IconProps> = ({ size, color = BLUE_ARROW }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M14 4l7 6.500-7 6.500v-4c-5 0-8 1.500-10 5.500 .5-6 4-10 10-10.500z" {...stroke(color, 1.9)} />
  </Svg>
);

export const PauseIcon: React.FC<IconProps> = ({ size, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="6" y="4.500" width="4" height="15" rx="1" fill={color} />
    <Rect x="14" y="4.500" width="4" height="15" rx="1" fill={color} />
  </Svg>
);

export const PlayIcon: React.FC<IconProps> = ({ size, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M7 4.500l12 7.500-12 7.500z" fill={color} />
  </Svg>
);

export const VolumeIcon: React.FC<IconProps & { muted?: boolean }> = ({ size, color = NAVY, muted }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z" {...stroke(color, 1.9)} />
    {muted ? (
      <Path d="M16 9.500l5 5M21 9.500l-5 5" {...stroke(color, 1.9)} />
    ) : (
      <Path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" {...stroke(color, 1.9)} />
    )}
  </Svg>
);

export const MicIcon: React.FC<IconProps & { muted?: boolean }> = ({ size, color = NAVY, muted }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="9" y="3" width="6" height="11" rx="3" {...stroke(color, 1.9)} />
    <Path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21" {...stroke(color, 1.9)} />
    {muted ? <Path d="M3 3l18 18" {...stroke('#D32F2F', 2.2)} /> : null}
  </Svg>
);

/** Camera with two circular arrows: "flip / switch camera". */
export const FlipCameraIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 5l1.200-1.500h3.600L15 5h3.500A2.500 2.500 0 0 1 21 7.500v9a2.500 2.500 0 0 1-2.500 2.500h-13A2.500 2.500 0 0 1 3 16.500v-9A2.500 2.500 0 0 1 5.500 5H9z"
      {...stroke(color, 1.7)}
    />
    <Path d="M14.800 11.200a3 3 0 0 0-5.400-1.200M9.200 8.300v1.900h1.900" {...stroke(color, 1.6)} />
    <Path d="M9.200 12.800a3 3 0 0 0 5.400 1.200M14.800 15.700v-1.900h-1.900" {...stroke(color, 1.6)} />
  </Svg>
);

export const RecordVideoIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="2" y="6.500" width="14" height="11" rx="2.500" {...stroke(color, 1.9)} />
    <Path d="M16 10.500l5.500-3v9l-5.500-3z" {...stroke(color, 1.9)} />
  </Svg>
);

export const SignalIcon: React.FC<IconProps> = ({ size, color = '#1B7F3B' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="14" width="3.500" height="6" rx="1" fill={color} />
    <Rect x="8.500" y="10" width="3.500" height="10" rx="1" fill={color} />
    <Rect x="14" y="6" width="3.500" height="14" rx="1" fill={color} />
    <Rect x="19.500" y="2.500" width="3.500" height="17.500" rx="1" fill={color} opacity={0.35} />
  </Svg>
);

export const TargetIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="6.500" {...stroke(color, 1.8)} />
    <Circle cx="12" cy="12" r="1.800" fill={color} />
    <Path d="M12 2v3.500M12 18.500V22M2 12h3.500M18.500 12H22" {...stroke(color, 1.8)} />
  </Svg>
);

export const MapFoldIcon: React.FC<IconProps> = ({ size, color = BLUE_ARROW }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 6.500l6-2.500 6 2.500 6-2.500v13.500l-6 2.500-6-2.500-6 2.500zM9 4v13.500M15 6.500V20" {...stroke(color, 1.8)} />
  </Svg>
);

export const ExpandIcon: React.FC<IconProps> = ({ size, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" {...stroke(color, 2.2)} />
  </Svg>
);

export const SendIcon: React.FC<IconProps> = ({ size, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 11.500L21 3l-8.500 18-2.200-7.300z" {...stroke(color, 1.9)} />
  </Svg>
);

export const CloudDownIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M7 18a4.500 4.500 0 0 1-.6-8.900A6 6 0 0 1 18 8.500 4.800 4.800 0 0 1 17.500 18" {...stroke(color, 1.8)} />
    <Path d="M12 11v8M8.500 15.500L12 19l3.500-3.500" {...stroke(color, 1.8)} />
  </Svg>
);

export const LayersIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 3l9 4.500-9 4.500-9-4.500zM3 12l9 4.500 9-4.500M3 16.500l9 4.500 9-4.500" {...stroke(color, 1.8)} />
  </Svg>
);
