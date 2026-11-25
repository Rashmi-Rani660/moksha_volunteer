import { getCaseLabel } from '../tasks/data';
import type { Task, TaskKind } from '../tasks/data';

export type ScheduleStatus = 'in_progress' | 'scheduled' | 'pending' | 'upcoming' | 'overdue' | 'completed';

export interface ScheduleItem {
  id: string;
  /** Start of the visit as epoch milliseconds. */
  at: number;
  /** English wording; translated with `t()` when shown. */
  title: string;
  caseId: string;
  location: string;
  person: string;
  relation: string;
  status: ScheduleStatus;
  deadlineAt: number;
  kind: TaskKind;
  /** An event the staff member added from "Add to Calendar"; it has no case, place or person. */
  custom?: boolean;
}

export interface ScheduleStatusMeta {
  label: string;
  background: string;
  color: string;
  /** Tint of the time / date block on the left of a card. */
  tint: string;
}

export const SCHEDULE_STATUS: Record<ScheduleStatus, ScheduleStatusMeta> = {
  in_progress: { label: 'In Progress', background: '#FFF1CC', color: '#B8760A', tint: '#FEF7E8' },
  scheduled: { label: 'Scheduled', background: '#DDE8FA', color: '#1E56A0', tint: '#EEF3FC' },
  pending: { label: 'Pending', background: '#E8E4FA', color: '#5B3FC0', tint: '#F3F1FC' },
  upcoming: { label: 'Upcoming', background: '#DDF1E2', color: '#1B7F3B', tint: '#EEF8F0' },
  overdue: { label: 'Overdue', background: '#FBDADA', color: '#D32F2F', tint: '#FDF0F0' },
  completed: { label: 'Completed', background: '#DDF1E2', color: '#1B7F3B', tint: '#EEF8F0' },
};

/** Dot under a day in the week strip, by the status of the day's first task. */
export const DOT_COLOR: Record<ScheduleStatus, string> = {
  in_progress: '#F5A623',
  scheduled: '#1E56A0',
  pending: '#F5C542',
  upcoming: '#1E56A0',
  overdue: '#D32F2F',
  completed: '#2E9E55',
};

const dayStart = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** A live task shown as a schedule row: it sits on the day it is due. */
export const toScheduleItem = (task: Task, now: number = Date.now()): ScheduleItem => {
  let status: ScheduleStatus;
  switch (task.status) {
    case 'completed':
      status = 'completed';
      break;
    case 'overdue':
      status = 'overdue';
      break;
    case 'in_progress':
      status = 'in_progress';
      break;
    default:
      status = dayStart(task.dueAt) > dayStart(now) ? 'upcoming' : 'pending';
  }
  return {
    id: task.id,
    at: task.dueAt,
    title: task.title,
    caseId: getCaseLabel(task),
    location: task.location,
    person: task.subject || `${task.bodyDetails.gender} Body`,
    relation: '',
    status,
    deadlineAt: task.dueAt,
    kind: task.kind,
  };
};

export const sameDay = (a: Date | number, b: Date | number) => {
  const x = new Date(a);
  const y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
};

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
