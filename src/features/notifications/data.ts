export type NotificationCategory = 'tasks' | 'messages' | 'system';

export type NotificationType =
  | 'approved'
  | 'resubmitted'
  | 'changes'
  | 'assigned'
  | 'deadline'
  | 'comment'
  | 'completed';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  category: NotificationCategory;
  /** English wording; translated with `t()` when shown. */
  title: string;
  message: string;
  /** Task name, case id and place of the task the notification is about. */
  task: string;
  caseId: string;
  location: string;
  /** Short status pill text. */
  badge: string;
  /** Moment of the notification as epoch milliseconds. */
  at: number;
  unread: boolean;
  /** Readable id (TSK-1234) of the task it is about, when there is one. */
  taskRef?: string;
}

export interface NotificationTheme {
  /** Card background. */
  background: string;
  /** Card border. */
  border: string;
  /** Round icon background. */
  iconBackground: string;
  /** Icon, and status pill text. */
  color: string;
  /** Status pill background. */
  badgeBackground: string;
}

export const NOTIFICATION_THEME: Record<NotificationType, NotificationTheme> = {
  approved: { background: '#EEF8F0', border: '#CFE8D6', iconBackground: '#D7EFDD', color: '#1B7F3B', badgeBackground: '#DDF1E2' },
  resubmitted: { background: '#F1F5FD', border: '#D6E1F5', iconBackground: '#DDE8FA', color: '#1E56A0', badgeBackground: '#DDE8FA' },
  changes: { background: '#FDF0F0', border: '#F5D3D3', iconBackground: '#FBDADA', color: '#D32F2F', badgeBackground: '#FBDADA' },
  assigned: { background: '#FEF7E8', border: '#F5E3B8', iconBackground: '#FBEBC4', color: '#B8760A', badgeBackground: '#FBEBC4' },
  deadline: { background: '#F1F5FD', border: '#D6E1F5', iconBackground: '#DDE8FA', color: '#1E56A0', badgeBackground: '#DDE8FA' },
  comment: { background: '#F4F2FD', border: '#DDD8F5', iconBackground: '#E5E0FA', color: '#5B3FC0', badgeBackground: '#E5E0FA' },
  completed: { background: '#EEF8F0', border: '#CFE8D6', iconBackground: '#D7EFDD', color: '#1B7F3B', badgeBackground: '#DDF1E2' },
};

