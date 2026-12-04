export type MessageGroup = 'team' | 'families' | 'announcements';

export type MessageTag =
  | 'Family'
  | 'Team'
  | 'Staff'
  | 'Volunteer'
  | 'Service Partner'
  | 'Operations'
  | 'Documentation'
  | 'Ghat'
  | 'Announcement';

export type AvatarKind = 'person' | 'team' | 'announcement';

export interface MessageThread {
  id: string;
  name: string;
  message: string;
  tag: MessageTag;
  group: MessageGroup;
  time: string;
  unread: number;
  /** True when the last message in the chat was sent by us (otherwise it was received). */
  sent?: boolean;
  /** Case this thread belongs to. Announcements have none and show for every case. */
  caseId?: string;
  avatar: AvatarKind;
  /** Background of the avatar circle. */
  tint: string;
  /** Colour of the initials / icon on it. */
  tintColor: string;
  /** Profile photo, when the person has one. */
  photo?: string;
}

export const TAG_COLORS: Record<MessageTag, { bg: string; color: string }> = {
  Family: { bg: '#DDF1E2', color: '#1B7F3B' },
  Team: { bg: '#DDE8FA', color: '#1E56A0' },
  Staff: { bg: '#DDE8FA', color: '#1E56A0' },
  Volunteer: { bg: '#DDF1E2', color: '#1B7F3B' },
  'Service Partner': { bg: '#FDEBD3', color: '#B8760A' },
  Operations: { bg: '#E5E0FA', color: '#5B3FC0' },
  Documentation: { bg: '#DDE8FA', color: '#1E56A0' },
  Ghat: { bg: '#FDEBD3', color: '#B8760A' },
  Announcement: { bg: '#FBDADA', color: '#D32F2F' },
};

export const initialsOf = (name: string): string =>
  name
    .replace(/[^A-Za-z ]/g, ' ')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0].toUpperCase())
    .join('');
