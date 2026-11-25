import { tr } from '../../i18n';

export type TaskStatus = 'pending' | 'in_progress' | 'overdue' | 'completed';

export type TaskKind =
  | 'document'
  | 'family'
  | 'logistics'
  | 'checklist'
  | 'completion'
  | 'meeting'
  | 'cremation';

export type TaskPriority = 'high' | 'medium' | 'low';

export type EvidenceKind = 'photo' | 'video' | 'document' | 'location';

/** One kind of proof a task needs, e.g. at least 5 photos. */
export interface EvidenceRequirement {
  kind: EvidenceKind;
  title: string;
  /** Minimum number of items needed to satisfy it. */
  min: number;
}

export type StepStatus = 'completed' | 'in_progress' | 'pending';

export interface TaskStep {
  title: string;
  subtitle: string;
  status: StepStatus;
}

export interface StepMeta {
  label: string;
  background: string;
  color: string;
}

export const STEP_META: Record<StepStatus, StepMeta> = {
  completed: { get label() { return tr('Completed'); }, background: '#E3F5E8', color: '#1B7F3B' },
  in_progress: { get label() { return tr('In Progress'); }, background: '#FFF1CC', color: '#B8760A' },
  pending: { get label() { return tr('Pending'); }, background: '#EAEEF4', color: '#5B6B84' },
};

/** Details of the deceased the task relates to. */
export interface BodyDetails {
  bodyId: string;
  gender: string;
  approxAge: string;
  handoverBy: string;
}

export interface Task {
  id: string;
  /** Mongo id of the case this task belongs to (empty when the task has no case). */
  caseId: string;
  /** Readable case number from the backend, e.g. MS-2026-000123. */
  caseNumber?: string;
  /** When the task was assigned, as epoch milliseconds. */
  assignedAt?: number;
  /** Who handed the task out. */
  assignedBy?: { name: string; team: string };
  title: string;
  description: string;
  sewaId: string;
  location: string;
  kind: TaskKind;
  status: TaskStatus;
  priority: TaskPriority;
  /** Due moment as epoch milliseconds. */
  dueAt: number;
  /** Gold sub-heading on the details screen; falls back to "<gender> Body". */
  subject?: string;
  /** Full text for the details screen; falls back to `description`. */
  longDescription?: string;
  bodyDetails: BodyDetails;
  /** Proof the task needs; falls back to `DEFAULT_EVIDENCE`. */
  evidence?: EvidenceRequirement[];
}

export interface StatusMeta {
  label: string;
  /** Pill / chip background. */
  background: string;
  /** Pill / chip border. */
  border: string;
  /** Text and icon colour. */
  color: string;
}

export const STATUS_META: Record<TaskStatus, StatusMeta> = {
  pending: { get label() { return tr('Pending'); }, background: '#FFF3DC', border: '#F2DFB5', color: '#A8620A' },
  in_progress: { get label() { return tr('In Progress'); }, background: '#E4EEFB', border: '#C9DCF3', color: '#1E56A0' },
  overdue: { get label() { return tr('Overdue'); }, background: '#FDE8E8', border: '#F6CACA', color: '#D32F2F' },
  completed: { get label() { return tr('Completed'); }, background: '#E3F5E8', border: '#C3E6CD', color: '#1B7F3B' },
};

export interface PriorityMeta {
  /** Value in the details strip ("High"). */
  label: string;
  /** Text on the pill next to the title ("Urgent"). */
  pillLabel: string;
  background: string;
  color: string;
}

export const PRIORITY_META: Record<TaskPriority, PriorityMeta> = {
  high: { get label() { return tr('High'); }, get pillLabel() { return tr('Urgent'); }, background: '#FDE8E8', color: '#D32F2F' },
  medium: { get label() { return tr('Medium'); }, get pillLabel() { return tr('Medium'); }, background: '#FFF3DC', color: '#A8620A' },
  low: { get label() { return tr('Low'); }, get pillLabel() { return tr('Low'); }, background: '#E3F5E8', color: '#1B7F3B' },
};

export interface KindMeta {
  /** Soft circle behind the icon. */
  background: string;
  color: string;
}

export const KIND_META: Record<TaskKind, KindMeta> = {
  document: { background: '#FDECEC', color: '#E53935' },
  family: { background: '#E7EFFC', color: '#1E56A0' },
  logistics: { background: '#FFF1DC', color: '#C77A12' },
  checklist: { background: '#FDECEC', color: '#E53935' },
  completion: { background: '#E6F4EA', color: '#1B7F3B' },
  meeting: { background: '#FFF1DC', color: '#C77A12' },
  cremation: { background: '#FFF0DA', color: '#D9730D' },
};

export const DEFAULT_EVIDENCE: EvidenceRequirement[] = [
  { kind: 'photo', get title() { return tr('Photos'); }, min: 5 },
  { kind: 'video', get title() { return tr('Video'); }, min: 1 },
  { kind: 'document', get title() { return tr('Documents'); }, min: 2 },
  { kind: 'location', get title() { return tr('Live Location'); }, min: 1 },
];

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** Sample due dates are offsets from "now" (in hours) so the relative labels always read sensibly. */
const dueIn = (hours: number) => Date.now() + hours * HOUR_MS;

const plural = (value: number, unit: 'day' | 'hour' | 'min') =>
  `${value} ${tr(value === 1 ? unit : `${unit}s`)}`;

/** "2 days", "5 hours", "12 mins". Rounds up while time is left, down once it has passed. */
const describeGap = (gap: number, roundUp: boolean): string => {
  if (gap >= DAY_MS) {
    return plural(Math.floor(gap / DAY_MS), 'day');
  }
  if (gap >= HOUR_MS) {
    return plural(roundUp ? Math.ceil(gap / HOUR_MS) : Math.floor(gap / HOUR_MS), 'hour');
  }
  return plural(Math.max(1, Math.round(gap / 60000)), 'min');
};

/**
 * "2 days left", "5 hours left", "4 hours ago"; overdue tasks read "1 day overdue", "2 days overdue".
 */
export const formatDueLabel = (
  dueAt: number,
  status?: TaskStatus,
  now: number = Date.now(),
): string => {
  const diff = dueAt - now;
  const future = diff >= 0;
  const gap = describeGap(Math.abs(diff), future);
  return future
    ? tr('{gap} left', { gap })
    : status === 'overdue'
    ? tr('{gap} overdue', { gap })
    : tr('{gap} ago', { gap });
};

/** Bare gap between now and the due moment, e.g. "2 hours". */
export const formatTimeGap = (dueAt: number, now: number = Date.now()): string =>
  describeGap(Math.abs(dueAt - now), dueAt >= now);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "27 Oct 2026" */
export const formatDate = (ms: number): string => {
  const date = new Date(ms);
  return `${date.getDate()} ${tr(MONTHS[date.getMonth()])} ${date.getFullYear()}`;
};

/** "04:00 PM" */
export const formatTime = (ms: number): string => {
  const date = new Date(ms);
  const hours = date.getHours() % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${String(hours).padStart(2, '0')}:${minutes} ${tr(date.getHours() >= 12 ? 'PM' : 'AM')}`;
};

/** Who handed the task out; the backend sends it, "Operations Team" is only the fallback. */
export const getAssignedBy = (task: Task): { name: string; team: string } => ({
  name: tr(task.assignedBy?.name || 'Operations Team'),
  team: tr(task.assignedBy?.team || 'Operations Team'),
});

/** When the task was assigned. Older tasks without the field fall back to a few days before the due date. */
export const getAssignedAt = (task: Task): number =>
  task.assignedAt ?? task.dueAt - 3 * DAY_MS - 1.5 * HOUR_MS;

/** The Case ID shown on screens: the real case number, else the body number. */
export const getCaseLabel = (task: Task): string => task.caseNumber || task.bodyDetails.bodyId;

const CREMATION_STEPS: Array<Pick<TaskStep, 'title' | 'subtitle'>> = [
  {
    get title() {
      return tr('Preparation & Verification');
    },
    get subtitle() {
      return tr('Confirm documents, body details and initial verification');
    },
  },
  {
    get title() {
      return tr('Transportation to Cremation Ghat');
    },
    get subtitle() {
      return tr('Arrange vehicle and coordinate team');
    },
  },
  {
    get title() {
      return tr('Cremation Process');
    },
    get subtitle() {
      return tr('Complete rituals as per protocol');
    },
  },
  {
    get title() {
      return tr('Record & Evidence Upload');
    },
    get subtitle() {
      return tr('Upload photos, video and documents');
    },
  },
  {
    get title() {
      return tr('Handover & Close Task');
    },
    get subtitle() {
      return tr('Submit final report and close task');
    },
  },
];

/** The five-step plan of a task, with the starting status of each step. */
export const buildSteps = (task: Task): TaskStep[] => {
  return CREMATION_STEPS.map((step, index) => ({
    title: step.title,
    subtitle: step.subtitle,
    status:
      task.status === 'completed'
        ? 'completed'
        : task.status !== 'pending' && index === 0
        ? 'in_progress'
        : 'pending',
  }));
};

const RAW_TASKS: Task[] = [];

/** Shows the free-text parts of a task in the language chosen right now. */
const localizeTask = (task: Task): Task =>
  Object.defineProperties({ ...task } as Task, {
    title: { get: () => tr(task.title), enumerable: true },
    description: { get: () => tr(task.description), enumerable: true },
    location: { get: () => tr(task.location), enumerable: true },
    subject: { get: () => (task.subject ? tr(task.subject) : undefined), enumerable: true },
    longDescription: {
      get: () => (task.longDescription ? tr(task.longDescription) : undefined),
      enumerable: true,
    },
    bodyDetails: {
      get: () => ({
        bodyId: task.bodyDetails.bodyId,
        gender: tr(task.bodyDetails.gender),
        approxAge: tr(task.bodyDetails.approxAge),
        handoverBy: tr(task.bodyDetails.handoverBy),
      }),
      enumerable: true,
    },
  });

export const TASKS: Task[] = RAW_TASKS.map(localizeTask);
