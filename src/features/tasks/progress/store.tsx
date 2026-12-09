import { isIndianMobile } from '../../../utils/phone';
import { Alert, AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildSteps,
  formatDate,
  formatTime,
  StepStatus,
  Task,
  TaskStatus,
} from '../data';
import type { UploadedFile } from '../uploads';
import { tr } from '../../../i18n';
import { apiClient } from '../../../services/api/apiClient';
import { refreshCaseFiles } from '../../family/caseFiles';
import {
  fetchMyTasks,
  respondToTask,
  updateTaskStep,
  deleteEvidence,
  uploadFileEvidence,
  uploadGpsEvidence,
  submitTask as apiSubmitTask,
  ApiTask,
} from '../services/taskApiService';

export type MediaItem = UploadedFile & {
  id: string;
  addedAt: number;
  /** Id of this item on the backend once it has been uploaded. */
  serverId?: string;
};

/** The step (0-4) each upload bucket on the screens belongs to; the backend stores it with the file. */
const BUCKET_STEP: Record<string, number> = {
  initial: 0,
  doc_identity: 0,
  doc_medical: 0,
  doc_police: 0,
  transport: 1,
  ritual: 2,
  ritualDocs: 2,
  evidence: 3,
  docs: 3,
  extra: 3,
  location: 3,
  handover: 4,
};

const BUCKETS_OF_STEP: Record<number, string[]> = Object.entries(BUCKET_STEP).reduce<Record<number, string[]>>(
  (all, [key, step]) => ({ ...all, [step]: [...(all[step] ?? []), key] }),
  {},
);

/** Puts a file stored on the backend back into the bucket it was uploaded from. */
const bucketFor = (stepIndex: number | undefined, kind: string, documentSlot?: string): string => {
  if (kind === 'location') return 'location';
  if (documentSlot && documentSlot in BUCKET_STEP) return documentSlot;
  const doc = kind === 'document';
  switch (stepIndex) {
    case 0: return 'initial';
    case 1: return 'transport';
    case 2: return doc ? 'ritualDocs' : 'ritual';
    case 4: return 'handover';
    default: return doc ? 'docs' : 'evidence';
  }
};

const DEFAULT_MIME: Record<string, string> = { photo: 'image/jpeg', video: 'video/mp4', document: 'application/pdf' };

export interface TaskProgressState {
  statuses: StepStatus[];
  completedAt: Array<number | undefined>;
  fields: Record<string, string>;
  checks: Record<string, boolean>;
  media: Record<string, MediaItem[]>;
  rating: number;
  submitted: boolean;
  submittedAt?: number;
  resubmittedAt?: number;
  edited: boolean;
}

export const MIN = { initial: 5, transport: 2, ritual: 3, evidence: 3, docs: 1, handover: 2 } as const;

export const RITUAL_CHECKS: Array<{ key: string; label: string }> = [
  { key: 'bodyReceived', label: 'Body received at ghat' },
  { key: 'panditArrived', label: 'Pandit / Purohit arrived' },
  { key: 'samagri', label: 'Ritual samagri arranged' },
  { key: 'familyPresent', label: 'Family present' },
  { key: 'cremationStarted', label: 'Cremation started' },
  { key: 'cremationDone', label: 'Cremation completed' },
];

function apiTaskToTask(api: ApiTask): Task {
  return {
    id: api.id,
    caseId: api.caseId ?? '',
    caseNumber: api.caseNumber,
    assignedAt: api.assignedAt,
    assignedBy: api.assignedBy,
    title: api.title,
    description: api.description,
    longDescription: api.longDescription,
    subject: api.subject,
    sewaId: api.sewaId,
    location: api.location,
    kind: api.kind,
    status: api.status as TaskStatus,
    priority: api.priority,
    dueAt: api.dueAt,
    bodyDetails: api.bodyDetails,
    evidence: api.evidence,
  };
}

const defaultFields = (task: Task): Record<string, string> => ({
  gender: task.bodyDetails.gender,
  approxAge: task.bodyDetails.approxAge,
  handoverBy: task.bodyDetails.handoverBy,
  vehicleNo: '',
  vehicleType: '',
  driverName: '',
  driverContact: '',
  ghatName: '',
  ghatLocation: '',
  ghatContact: '',
  pandit: '',
  ritualType: '',
  familyRep: '',
  familyContact: '',
  cremationTime: `${formatDate(task.dueAt)}, ${formatTime(task.dueAt)}`,
  handoverTo: '',
  relation: '',
  handoverContact: '',
  otherItems: '',
  feedback: '',
  remarks1: '',
  remarks2: '',
  remarks3: '',
  remarks4: '',
  remarks5: '',
});

export const initProgress = (task: Task): TaskProgressState => {
  const statuses = buildSteps(task).map(step => step.status);
  return {
    statuses,
    completedAt: statuses.map(status => (status === 'completed' ? task.dueAt : undefined)),
    fields: defaultFields(task),
    checks: {},
    media: {},
    rating: 0,
    submitted: false,
    edited: false,
  };
};

function apiProgressToState(api: ApiTask, task: Task): TaskProgressState {
  const prog = api.progress;
  if (!prog) {
    return initProgress(task);
  }
  return {
    statuses: (prog.statuses ?? buildSteps(task).map(s => s.status)) as StepStatus[],
    completedAt: (prog.completedAt ?? []).map(v => v ?? undefined),
    fields: { ...defaultFields(task), ...(prog.fields ?? {}) },
    checks: prog.checks ?? {},
    media: (prog.media ?? []).reduce<Record<string, MediaItem[]>>((all, item) => {
      const key = bucketFor(item.stepIndex, item.kind, item.documentSlot);
      const geo = item.gpsLocation;
      all[key] = [
        ...(all[key] ?? []),
        {
          id: item.id,
          serverId: item.id,
          uri: geo ? `geo:${geo.latitude},${geo.longitude}` : item.url,
          name: item.name ?? 'file',
          kind: item.kind,
          addedAt: item.addedAt,
        },
      ];
      return all;
    }, {}),
    rating: prog.rating ?? 0,
    submitted: prog.submitted ?? false,
    submittedAt: prog.submittedAt,
    resubmittedAt: prog.resubmittedAt,
    edited: false,
  };
}

export const deriveTaskStatus = (task: Task, state?: TaskProgressState): TaskStatus => {
  if (task.status === 'completed') return 'completed';
  if (!state) return task.status;
  if (state.submitted || state.statuses.every(s => s === 'completed')) return 'completed';
  if (task.status === 'pending' && state.statuses.some(s => s !== 'pending')) return 'in_progress';
  return task.status;
};

export const submissionRoute = (state: TaskProgressState) =>
  state.resubmittedAt ? ('TaskResubmitted' as const) : ('TaskSubmitted' as const);

export const missingForStep = (step: number, state: TaskProgressState): string[] => {
  // Only files the backend has accepted count; a file still uploading (or one it rejected) does not.
  const count = (key: string) => (state.media[key] ?? []).filter(item => item.serverId).length;
  const missing: string[] = [];
  const need = (key: string, min: number, label: string) => {
    if (count(key) < min) {
      missing.push(`${tr(label)}: ${tr('{count} of {min}', { count: count(key), min })}`);
    }
  };
  const stepBuckets = BUCKETS_OF_STEP[step] ?? [];
  if (stepBuckets.some(key => (state.media[key] ?? []).some(item => !item.serverId))) {
    missing.push(tr('Files are still uploading. Please wait a moment.'));
  }
  switch (step) {
    case 0:
      need('initial', MIN.initial, 'Initial photos');
      break;
    case 1: need('transport', MIN.transport, 'Transportation photos'); break;
    case 2:
      if (RITUAL_CHECKS.some(item => !state.checks[item.key])) {
        missing.push(tr('Ritual checklist: tick every item'));
      }
      break;
    case 3:
      need('evidence', MIN.evidence, 'Photo & video evidence');
      need('docs', MIN.docs, 'Documents');
      break;
    case 4:
      need('handover', MIN.handover, 'Handover photos');
      if (!state.fields.handoverTo.trim()) missing.push(tr('Handover to: enter a name'));
      break;
  }
  const badPhone = (key: string, label: string) => {
    const v = (state.fields[key] ?? '').trim();
    if (v && !isIndianMobile(v)) missing.push(tr(label + ': enter a valid 10 digit Indian mobile number'));
  };
  if (step === 1) badPhone('driverContact', 'Contact No.');
  if (step === 2) badPhone('ghatContact', 'Ghat Authority Contact');
  if (step === 4) badPhone('handoverContact', 'Contact No.');
  return missing;
};

const ratio = (count: number, min: number) => Math.min(1, count / min);

export const stepFraction = (step: number, state: TaskProgressState): number => {
  const count = (key: string) => state.media[key]?.length ?? 0;
  switch (step) {
    case 0: return ratio(count('initial'), MIN.initial);
    case 1: return ratio(count('transport'), MIN.transport);
    case 2: {
      const ticked = RITUAL_CHECKS.filter(item => state.checks[item.key]).length;
      return ticked / RITUAL_CHECKS.length;
    }
    case 3: return (ratio(count('evidence'), MIN.evidence) + ratio(count('docs'), MIN.docs)) / 2;
    default: return (ratio(count('handover'), MIN.handover) + (state.fields.handoverTo.trim() ? 1 : 0)) / 2;
  }
};

export const progressPercent = (state: TaskProgressState): number => {
  const total = state.statuses.length;
  const done = state.statuses.filter(s => s === 'completed').length;
  if (done === total) return 100;
  const active = state.statuses.findIndex(s => s === 'in_progress');
  const partial = active === -1 ? 0 : stepFraction(active, state);
  return Math.min(99, Math.round(((done + partial) / total) * 100));
};

// ─── Store ────────────────────────────────────────────────────────────────────

interface Store {
  tasks: Task[];
  loadingTasks: boolean;
  errorTasks: string | null;
  progressAll: Record<string, TaskProgressState>;
  setProgressAll: React.Dispatch<React.SetStateAction<Record<string, TaskProgressState>>>;
  reloadTasks: () => Promise<void>;
  /** Quiet refresh: no spinner, keeps the current list if the network fails. */
  refreshTasks: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

/** Off in the volunteer app — see loadTasks. */
const STAFF_TASKS_ENABLED = false;

export const TaskProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [errorTasks, setErrorTasks] = useState<string | null>(null);
  const [progressAll, setProgressAll] = useState<Record<string, TaskProgressState>>({});
  const apiTasksRef = useRef<ApiTask[]>([]);

  const loadTasks = useCallback(async (silent = false) => {
    // Tasks are the staff app's work list: the backend only gives them to staff (a volunteer gets
    // 403), so this app never asks. A volunteer's work is their case assignments (assignmentsStore).
    if (!STAFF_TASKS_ENABLED) {
      apiTasksRef.current = [];
      setTasks([]);
      setErrorTasks(null);
      setLoadingTasks(false);
      return;
    }
    try {
      if (!silent) {
        setLoadingTasks(true);
        setErrorTasks(null);
      }
      const result = await fetchMyTasks();
      // Declined tasks are no longer the volunteer's work, so they are not listed.
      const live = result.tasks.filter(task => task.status !== 'declined');
      apiTasksRef.current = live;
      const mobileTasks = live.map(apiTaskToTask);
      setTasks(mobileTasks);
      setProgressAll(prev => {
        const next = { ...prev };
        live.forEach(apiTask => {
          const mobileTask = mobileTasks.find(t => t.id === apiTask.id);
          if (!mobileTask) return;
          const known = next[apiTask.id];
          if (!known) {
            next[apiTask.id] = apiProgressToState(apiTask, mobileTask);
          } else if (apiTask.status === 'completed' || apiTask.progress?.submitted) {
            next[apiTask.id] = {
              ...known,
              submitted: true,
              submittedAt: apiTask.progress?.submittedAt || known.submittedAt || Date.now(),
              statuses: known.statuses.map(() => 'completed'),
              edited: false,
            };
          } else if (!known.edited && apiTask.progress && known.submitted !== apiTask.progress.submitted) {
            // The manager asked for changes (or closed it): follow the backend, keep what was typed here.
            next[apiTask.id] = {
              ...known,
              submitted: apiTask.progress.submitted,
              submittedAt: apiTask.progress.submittedAt,
              resubmittedAt: apiTask.progress.submitted ? known.resubmittedAt : undefined,
            };
          }
        });
        return next;
      });
    } catch (err: any) {
      if (!silent) setErrorTasks(err?.message ?? 'Failed to load tasks');
    } finally {
      if (!silent) setLoadingTasks(false);
    }
  }, []);

  // Load once the user is signed in (the token arrives after the app mounts) and clear on logout.
  useEffect(() => {
    return apiClient.onAuthTokenChange(token => {
      if (token) {
        loadTasks();
      } else {
        apiTasksRef.current = [];
        setTasks([]);
        setProgressAll({});
        setErrorTasks(null);
      }
    });
  }, [loadTasks]);

  // Covers the case where a token was already set before this provider subscribed.
  useEffect(() => {
    if (apiClient.hasAuthToken()) loadTasks();
  }, [loadTasks]);

  // Coming back to the app: pick up tasks the office assigned (or changed) meanwhile.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active' && apiClient.hasAuthToken()) loadTasks(true);
    });
    return () => sub.remove();
  }, [loadTasks]);

  const refreshTasks = useCallback(() => loadTasks(true), [loadTasks]);

  const value = useMemo(
    () => ({
      tasks,
      loadingTasks,
      errorTasks,
      progressAll,
      setProgressAll,
      reloadTasks: () => loadTasks(),
      refreshTasks,
    }),
    [tasks, loadingTasks, errorTasks, progressAll, loadTasks, refreshTasks],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

let mediaCounter = 0;

export const useTaskProgress = (taskId: string) => {
  const store = useContext(Ctx);
  if (!store) throw new Error('useTaskProgress must be used inside TaskProgressProvider');
  const { tasks, progressAll, setProgressAll, reloadTasks } = store;
  const task = tasks.find(item => item.id === taskId);
  const state = task ? progressAll[taskId] ?? initProgress(task) : undefined;

  const update = useCallback(
    (fn: (current: TaskProgressState) => TaskProgressState) => {
      if (!task) return;
      setProgressAll(prev => {
        const before = prev[task.id] ?? initProgress(task);
        const after = fn(before);
        const changed =
          before.submitted &&
          after !== before &&
          after.submittedAt === before.submittedAt &&
          after.resubmittedAt === before.resubmittedAt;
        return { ...prev, [task.id]: changed ? { ...after, edited: true } : after };
      });
    },
    [task, setProgressAll],
  );

  return {
    task,
    state,
    update,
    reloadTasks,
    field: (key: string) => state?.fields[key] ?? '',
    media: (key: string) => state?.media[key] ?? [],
    checked: (key: string) => state?.checks[key] ?? false,
    setField: (key: string, value: string) =>
      update(s => ({ ...s, fields: { ...s.fields, [key]: value } })),
    toggle: (key: string) =>
      update(s => ({ ...s, checks: { ...s.checks, [key]: !s.checks[key] } })),
    setRating: (rating: number) => update(s => ({ ...s, rating })),
    /** Adds files on the phone at once and uploads each to the backend; a failed upload is taken back out. */
    addMedia: (key: string, files: UploadedFile[], replace = false) => {
      const added: MediaItem[] = files.map(file => ({
        ...file,
        id: `m${(mediaCounter += 1)}`,
        addedAt: Date.now(),
      }));
      const kept = replace ? added.slice(0, 1) : added;
      if (replace) {
        (state?.media[key] ?? []).forEach(old => {
          if (old.serverId) deleteEvidence(taskId, old.serverId).catch(() => {});
        });
      }
      update(s => ({
        ...s,
        media: { ...s.media, [key]: replace ? kept : [...(s.media[key] ?? []), ...kept] },
      }));
      const stepIndex = BUCKET_STEP[key];
      kept.forEach(async item => {
        try {
          let serverId: string;
          if (item.kind === 'location') {
            const coordsStr = item.uri.replace('geo:', '').split('?')[0];
            const [latitude, longitude] = coordsStr.split(',').map(Number);
            serverId = (await uploadGpsEvidence(taskId, stepIndex ?? 3, latitude, longitude, item.name)).mediaItem.id;
          } else {
            const result = await uploadFileEvidence(
              taskId,
              item.kind,
              { uri: item.uri, name: item.name || 'file', type: item.mimeType ?? DEFAULT_MIME[item.kind] ?? 'application/octet-stream' },
              stepIndex,
              key.startsWith('doc_') ? key : undefined,
            );
            serverId = result.mediaItem.id;
            refreshCaseFiles().catch(() => {});
          }
          update(s => ({
            ...s,
            media: { ...s.media, [key]: (s.media[key] ?? []).map(m => (m.id === item.id ? { ...m, serverId } : m)) },
          }));
        } catch (err: any) {
          update(s => ({
            ...s,
            media: { ...s.media, [key]: (s.media[key] ?? []).filter(m => m.id !== item.id) },
          }));
          Alert.alert(tr('Upload failed'), err?.message ?? tr('Please try again.'));
        }
      });
    },
    removeMedia: (key: string, id: string) => {
      const gone = state?.media[key]?.find(m => m.id === id);
      if (gone?.serverId) {
        deleteEvidence(taskId, gone.serverId)
          .then(() => refreshCaseFiles())
          .catch(() => {});
      }
      update(s => ({
        ...s,
        media: { ...s.media, [key]: (s.media[key] ?? []).filter(m => m.id !== id) },
      }));
    },
    start: () => {
      if (state && state.statuses.every(status => status === 'pending')) {
        // Accepting on the backend moves the task to "in progress" and opens step 1.
        respondToTask(taskId, 'ACCEPT').catch(() => {});
      }
      update(s => {
        if (s.statuses.some(status => status !== 'pending')) return s;
        return { ...s, statuses: s.statuses.map((status, i) => (i === 0 ? 'in_progress' : status)) };
      });
    },
    completeStep: (index: number) =>
      update(s => {
        const statuses = [...s.statuses];
        const completedAt = [...s.completedAt];
        statuses[index] = 'completed';
        completedAt[index] = Date.now();
        const next = statuses.findIndex((status, i) => i > index && status === 'pending');
        if (next !== -1) statuses[next] = 'in_progress';
        return { ...s, statuses, completedAt };
      }),
    /** Sync step to backend (optimistic update + background sync). */
    /** Saves the step on the backend first; if that fails nothing changes on the phone and the error is thrown. */
    syncStep: async (
      index: number,
      status: 'pending' | 'in_progress' | 'completed',
      fields?: Record<string, string>,
      checks?: Record<string, boolean>,
    ) => {
      await updateTaskStep(taskId, index, status, fields, checks);
      update(s => {
        const statuses = [...s.statuses];
        const completedAt = [...s.completedAt];
        statuses[index] = status;
        if (status === 'completed') {
          completedAt[index] = Date.now();
          const next = statuses.findIndex((st, i) => i > index && st === 'pending');
          if (next !== -1) statuses[next] = 'in_progress';
        }
        return {
          ...s,
          statuses,
          completedAt,
          fields: fields ? { ...s.fields, ...fields } : s.fields,
          checks: checks ? { ...s.checks, ...checks } : s.checks,
        };
      });
    },
    /** Declines the assignment on the backend; the task then leaves this volunteer's list. */
    decline: async (reason: string) => {
      await respondToTask(taskId, 'DECLINE', reason);
      await reloadTasks();
    },
    /** First submission or resubmission — calls the live backend. */
    submit: async (rating?: number, feedback?: string, remarks?: string) => {
      // Throws when the backend rejects it, so the screen can tell the user instead of faking success.
      await apiSubmitTask(taskId, rating && rating >= 1 ? rating : undefined, feedback || undefined, remarks || undefined);
      update(s => ({
        ...s,
        submitted: true,
        submittedAt: s.submittedAt ?? Date.now(),
        resubmittedAt: s.submitted ? Date.now() : undefined,
        edited: false,
        statuses: s.statuses.map(() => 'completed'),
      }));
      await reloadTasks();
    },
  };
};

export type TaskProgressApi = ReturnType<typeof useTaskProgress>;

export interface TaskView extends Task {
  percent: number;
  submitted: boolean;
}

export const useTaskViews = (): TaskView[] => {
  const store = useContext(Ctx);
  if (!store) throw new Error('useTaskViews must be used inside TaskProgressProvider');
  return store.tasks.map(task => {
    const state = store.progressAll[task.id] ?? initProgress(task);
    return {
      ...task,
      status: deriveTaskStatus(task, state),
      percent: progressPercent(state),
      submitted: state.submitted,
    };
  });
};

export const useTasksLoadingState = () => {
  const store = useContext(Ctx);
  if (!store) throw new Error('useTasksLoadingState must be used inside TaskProgressProvider');
  return { loading: store.loadingTasks, error: store.errorTasks, reload: store.reloadTasks };
};

/** Quietly re-fetches the tasks every time the screen comes into view, so new assignments show up at once. */
export const useRefreshTasksOnFocus = () => {
  const store = useContext(Ctx);
  const refresh = store?.refreshTasks;
  useFocusEffect(
    useCallback(() => {
      refresh?.();
    }, [refresh]),
  );
};
