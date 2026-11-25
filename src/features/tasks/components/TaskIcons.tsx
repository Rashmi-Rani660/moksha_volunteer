import React from 'react';
import Svg, { Circle, Line, Path, Polygon, Polyline, Rect } from 'react-native-svg';
import type { TaskKind, TaskStatus } from '../data';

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

export const ChevronRightIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" {...stroke(color, 2.6)} />
  </Svg>
);

export const PlusIcon: React.FC<IconProps> = ({ size, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Line x1="12" y1="4" x2="12" y2="20" {...stroke(color, 2)} />
    <Line x1="4" y1="12" x2="20" y2="12" {...stroke(color, 2)} />
  </Svg>
);

export const ListIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 6h12M9 12h12M9 18h12" {...stroke(color, 2.4)} />
    <Circle cx="4" cy="6" r="1.4" fill={color} />
    <Circle cx="4" cy="12" r="1.4" fill={color} />
    <Circle cx="4" cy="18" r="1.4" fill={color} />
  </Svg>
);

export const ClockIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9.2" {...stroke(color, 2)} />
    <Path d="M12 6.8V12l3.4 2" {...stroke(color, 2)} />
  </Svg>
);

export const RefreshIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polyline points="23 4 23 10 17 10" {...stroke(color, 2)} />
    <Polyline points="1 20 1 14 7 14" {...stroke(color, 2)} />
    <Path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" {...stroke(color, 2)} />
  </Svg>
);

export const AlertCircleIcon: React.FC<IconProps> = ({ size, color = '#D32F2F' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="11" fill={color} />
    <Line x1="12" y1="6.5" x2="12" y2="13" {...stroke('#FFFFFF', 2.6)} />
    <Circle cx="12" cy="17.4" r="1.5" fill="#FFFFFF" />
  </Svg>
);

export const CheckCircleIcon: React.FC<IconProps> = ({ size, color = '#1B7F3B' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="11" fill={color} />
    <Polyline points="7 12.5 10.5 16 17 9" {...stroke('#FFFFFF', 2.6)} />
  </Svg>
);

export const SearchIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="11" cy="11" r="7" {...stroke(color, 2.2)} />
    <Line x1="16.2" y1="16.2" x2="21" y2="21" {...stroke(color, 2.2)} />
  </Svg>
);

export const FilterIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" {...stroke(color, 2)} />
  </Svg>
);

export const SortIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M7 20V4M7 4L3.5 7.5M7 4l3.5 3.5" {...stroke(color, 2.2)} />
    <Path d="M17 4v16M17 20l-3.5-3.5M17 20l3.5-3.5" {...stroke(color, 2.2)} />
  </Svg>
);

export const PinIcon: React.FC<IconProps> = ({ size, color = '#1E56A0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20 10c0 6.5-8 12-8 12S4 16.5 4 10a8 8 0 0 1 16 0z" {...stroke(color, 2.2)} />
    <Circle cx="12" cy="10" r="2.8" {...stroke(color, 2.2)} />
  </Svg>
);

export const CalendarIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="4.5" width="18" height="16.5" rx="2.5" {...stroke(color, 1.8)} />
    <Line x1="8" y1="2.5" x2="8" y2="6.5" {...stroke(color, 1.8)} />
    <Line x1="16" y1="2.5" x2="16" y2="6.5" {...stroke(color, 1.8)} />
    <Line x1="3" y1="10" x2="21" y2="10" {...stroke(color, 1.8)} />
    <Circle cx="8" cy="14" r="1" fill={color} />
    <Circle cx="12" cy="14" r="1" fill={color} />
    <Circle cx="16" cy="14" r="1" fill={color} />
    <Circle cx="8" cy="17.5" r="1" fill={color} />
    <Circle cx="12" cy="17.5" r="1" fill={color} />
  </Svg>
);

/** Three people: department / family group. */
export const GroupIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="7.6" r="2.7" {...stroke(color, 1.8)} />
    <Path d="M7.4 19v-1.3a3.6 3.6 0 0 1 3.6-3.6h2a3.6 3.6 0 0 1 3.6 3.6V19" {...stroke(color, 1.8)} />
    <Circle cx="5" cy="10" r="2" {...stroke(color, 1.8)} />
    <Path d="M1.6 18.4v-.8a2.8 2.8 0 0 1 2.8-2.8h.6" {...stroke(color, 1.8)} />
    <Circle cx="19" cy="10" r="2" {...stroke(color, 1.8)} />
    <Path d="M22.4 18.4v-.8a2.8 2.8 0 0 0-2.8-2.8H19" {...stroke(color, 1.8)} />
  </Svg>
);

export const ChevronLeftIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" {...stroke(color, 2.4)} />
  </Svg>
);

export const MoreVerticalIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="5" r="2" fill={color} />
    <Circle cx="12" cy="12" r="2" fill={color} />
    <Circle cx="12" cy="19" r="2" fill={color} />
  </Svg>
);

export const HourglassIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 2h12M6 22h12" {...stroke(color, 2)} />
    <Path
      d="M7 2v4.5a5 5 0 0 0 1.6 3.6L12 12l-3.4 1.9A5 5 0 0 0 7 17.5V22M17 2v4.5a5 5 0 0 1-1.6 3.6L12 12l3.4 1.9a5 5 0 0 1 1.6 3.6V22"
      {...stroke(color, 2)}
    />
  </Svg>
);

export const FlagIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 21V3.5" {...stroke(color, 2.2)} />
    <Path d="M5 4h12.5l-2.7 4.2 2.7 4.2H5" {...stroke(color, 2.2)} />
  </Svg>
);

export const CameraIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3.5l1.8-2.5h5.4L16.5 6H20a2 2 0 0 1 2 2z"
      {...stroke(color, 2)}
    />
    <Circle cx="12" cy="13" r="3.8" {...stroke(color, 2)} />
  </Svg>
);

export const ImageIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="18" height="18" rx="2.5" {...stroke(color, 2)} />
    <Circle cx="8.5" cy="8.5" r="1.6" {...stroke(color, 2)} />
    <Polyline points="21 15.5 15.5 10 5 21" {...stroke(color, 2)} />
  </Svg>
);

export const VideoIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="1.5" y="5" width="14.5" height="14" rx="2.5" {...stroke(color, 2)} />
    <Polygon points="22.5 7.5 16 12 22.5 16.5" {...stroke(color, 2)} />
  </Svg>
);

export const FileTextIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" {...stroke(color, 2)} />
    <Polyline points="14 2 14 8 20 8" {...stroke(color, 2)} />
    <Line x1="16" y1="13" x2="8" y2="13" {...stroke(color, 2)} />
    <Line x1="16" y1="17" x2="8" y2="17" {...stroke(color, 2)} />
    <Line x1="10" y1="9" x2="8" y2="9" {...stroke(color, 2)} />
  </Svg>
);

export const MessageIcon: React.FC<IconProps> = ({ size, color = NAVY }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" {...stroke(color, 2)} />
    <Line x1="8" y1="9" x2="16" y2="9" {...stroke(color, 2)} />
    <Line x1="8" y1="13" x2="13" y2="13" {...stroke(color, 2)} />
  </Svg>
);

export const PlusCircleIcon: React.FC<IconProps> = ({ size, color = '#9FB1D1' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="11" fill={color} />
    <Line x1="12" y1="6.5" x2="12" y2="17.5" {...stroke('#FFFFFF', 2.4)} />
    <Line x1="6.5" y1="12" x2="17.5" y2="12" {...stroke('#FFFFFF', 2.4)} />
  </Svg>
);

export const TrashIcon: React.FC<IconProps> = ({ size, color = '#D32F2F' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polyline points="3 6 5 6 21 6" {...stroke(color, 2)} />
    <Path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" {...stroke(color, 2)} />
    <Line x1="10" y1="11" x2="10" y2="17" {...stroke(color, 2)} />
    <Line x1="14" y1="11" x2="14" y2="17" {...stroke(color, 2)} />
  </Svg>
);

/** Funeral pyre: flame over crossed logs. Keeps its own colours. */
export const PyreIcon: React.FC<{ size: number }> = ({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
    <Path
      d="M24 3c1.6 6-3.4 8.6-3.4 14 0 2.6 1.8 4.4 3.6 4.4 3.4 0 6-3 5.2-7.2 4.6 2.6 7.4 7.6 7.4 12.8A12.8 12.8 0 0 1 24 40a12.8 12.8 0 0 1-12.8-12.8c0-6 3.6-9.4 6-12.8C20.4 10.4 23.4 8 24 3z"
      fill="#F08A1C"
    />
    <Path
      d="M24 20c.8 3-2 4.6-2 7.4 0 2 1.2 3.4 2.6 3.4 2.4 0 4-2 3.6-4.6-.6-2.2-2.4-3.2-4.2-6.2z"
      fill="#FFD25E"
    />
    <Path d="M5 41.5l38-4M5 37.5l38 4" stroke="#B8761F" strokeWidth={3.4} strokeLinecap="round" />
    <Path d="M9 44.5h30" stroke="#B8761F" strokeWidth={3} strokeLinecap="round" />
  </Svg>
);

export const StatusIcon: React.FC<IconProps & { status: TaskStatus }> = ({ status, size, color }) => {
  switch (status) {
    case 'overdue':
      return <AlertCircleIcon size={size} color={color} />;
    case 'in_progress':
      return <RefreshIcon size={size} color={color} />;
    case 'completed':
      return <CheckCircleIcon size={size} color={color} />;
    case 'pending':
      return <ClockIcon size={size} color={color} />;
  }
};

export const TaskKindIcon: React.FC<IconProps & { kind: TaskKind }> = ({ kind, size, color = NAVY }) => {
  switch (kind) {
    case 'document':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" {...stroke(color, 1.6)} />
          <Polyline points="14 2 14 8 20 8" {...stroke(color, 1.6)} />
          <Line x1="16" y1="13" x2="8" y2="13" {...stroke(color, 1.6)} />
          <Line x1="16" y1="17" x2="8" y2="17" {...stroke(color, 1.6)} />
          <Line x1="10" y1="9" x2="8" y2="9" {...stroke(color, 1.6)} />
        </Svg>
      );
    case 'family':
    case 'meeting':
      return <GroupIcon size={size} color={color} />;
    case 'cremation':
      return <PyreIcon size={size} />;
    case 'logistics':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="1" y="4" width="15" height="12" rx="1.5" {...stroke(color, 1.6)} />
          <Path d="M16 8h4l3 3.2V16h-7z" {...stroke(color, 1.6)} />
          <Circle cx="5.5" cy="18.5" r="2.3" {...stroke(color, 1.6)} fill="#FFFFFF" />
          <Circle cx="18.5" cy="18.5" r="2.3" {...stroke(color, 1.6)} fill="#FFFFFF" />
        </Svg>
      );
    case 'checklist':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M9 3.5h6a1 1 0 0 1 1 1V6H8V4.5a1 1 0 0 1 1-1z" {...stroke(color, 1.6)} />
          <Path
            d="M8 5H6.5A1.5 1.5 0 0 0 5 6.5v13A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 17.5 5H16"
            {...stroke(color, 1.6)}
          />
          <Polyline points="8.2 11.2 9.2 12.2 11 10.2" {...stroke(color, 1.6)} />
          <Line x1="13" y1="11.4" x2="16" y2="11.4" {...stroke(color, 1.6)} />
          <Polyline points="8.2 16.2 9.2 17.2 11 15.2" {...stroke(color, 1.6)} />
          <Line x1="13" y1="16.4" x2="16" y2="16.4" {...stroke(color, 1.6)} />
        </Svg>
      );
    case 'completion':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h5" {...stroke(color, 1.6)} />
          <Path d="M13 2l6 6v3" {...stroke(color, 1.6)} />
          <Polyline points="13 2 13 8 19 8" {...stroke(color, 1.6)} />
          <Line x1="8" y1="13" x2="12" y2="13" {...stroke(color, 1.6)} />
          <Line x1="8" y1="17" x2="11" y2="17" {...stroke(color, 1.6)} />
          <Circle cx="17.5" cy="17.5" r="5" fill={color} />
          <Polyline points="15 17.6 17 19.5 20.2 15.8" {...stroke('#FFFFFF', 1.8)} />
        </Svg>
      );
  }
};
