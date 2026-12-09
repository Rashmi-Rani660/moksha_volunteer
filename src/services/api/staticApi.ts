/**
 * STATIC DATA MODE
 *
 * While the Volunteer app is being built screen-by-screen, there is no backend call at all:
 * `apiClient` hands every request to `handleStaticRequest`, which answers from the sample data
 * below (kept in memory, so accepting a task, adding an expense or reading a notification still
 * works during a session). The answers use exactly the same shapes as the real API, so wiring the
 * real backend later is one switch: set `USE_STATIC_DATA` to false in `apiClient.ts`.
 */
import { ENDPOINTS } from './endpoints';

const HOUR = 60 * 60 * 1000;
const now = () => Date.now();
const ok = <T,>(data: T, message = 'OK') => ({ success: true, data, message });

// ── Signed-in volunteer ─────────────────────────────────────────────────────
const VOLUNTEER_USER = {
  id: 'vol-001',
  name: 'Ramesh Kumar',
  title: 'Mr.',
  phone: '9876543210',
  email: 'ramesh.kumar@example.com',
  employeeId: 'MSV-2026-000001',
  volunteerId: 'MSV-2026-000001',
  department: 'Varanasi',
  designation: 'Volunteer',
  avatarUrl: '',
  userType: 'VOLUNTEER',
};

// ── Tasks ───────────────────────────────────────────────────────────────────
type AnyObj = Record<string, any>;

const body = (bodyId: string, gender: string, approxAge: string, handoverBy: string) => ({
  bodyId,
  gender,
  approxAge,
  handoverBy,
});

const tasks: AnyObj[] = [
  {
    id: 'TSK-1001',
    caseId: 'case-001',
    caseNumber: 'MS-2026-000123',
    title: 'Cremation & Final Rites Assistance',
    description: 'Complete the rites at Manikarnika Ghat and upload proof.',
    longDescription:
      'Receive the body at the ghat, coordinate with the pandit and the family, complete the cremation rites and upload photos, video and documents as proof.',
    subject: 'Male Body',
    sewaId: 'MS-2026-000123',
    location: 'Manikarnika Ghat, Varanasi',
    kind: 'cremation',
    status: 'pending',
    priority: 'high',
    dueAt: now() + 5 * HOUR,
    assignedAt: now() - 2 * HOUR,
    bodyDetails: body('UB-2026-101', 'Male', '55', 'Hospital'),
    assignedBy: { name: 'Operations Team', team: 'Operations Team' },
  },
  {
    id: 'TSK-1002',
    caseId: 'case-002',
    caseNumber: 'MS-2026-000124',
    title: 'Family Coordination & Documents',
    description: 'Meet the family and collect the death certificate and ID proof.',
    subject: 'Female Body',
    sewaId: 'MS-2026-000124',
    location: 'Assi Ghat Road, Varanasi',
    kind: 'document',
    status: 'in_progress',
    priority: 'medium',
    dueAt: now() + 20 * HOUR,
    assignedAt: now() - 6 * HOUR,
    bodyDetails: body('UB-2026-102', 'Female', '62', 'Family'),
    assignedBy: { name: 'Operations Team', team: 'Operations Team' },
  },
  {
    id: 'TSK-1003',
    caseId: 'case-003',
    caseNumber: 'MS-2026-000120',
    title: 'Ambulance & Transport Arrangement',
    description: 'Arrange the vehicle and driver for pickup from the hospital.',
    subject: 'Male Body',
    sewaId: 'MS-2026-000120',
    location: 'BHU Trauma Centre, Varanasi',
    kind: 'logistics',
    status: 'overdue',
    priority: 'high',
    dueAt: now() - 3 * HOUR,
    assignedAt: now() - 30 * HOUR,
    bodyDetails: body('UB-2026-098', 'Male', '40', 'Hospital'),
    assignedBy: { name: 'Operations Team', team: 'Operations Team' },
  },
  {
    id: 'TSK-1004',
    caseId: 'case-004',
    caseNumber: 'MS-2026-000115',
    title: 'Final Checklist & Case Completion',
    description: 'Verify every step and close the case.',
    subject: 'Male Body',
    sewaId: 'MS-2026-000115',
    location: 'Harishchandra Ghat, Varanasi',
    kind: 'completion',
    status: 'completed',
    priority: 'low',
    dueAt: now() - 48 * HOUR,
    assignedAt: now() - 72 * HOUR,
    bodyDetails: body('UB-2026-090', 'Male', '71', 'Family'),
    assignedBy: { name: 'Operations Team', team: 'Operations Team' },
  },
];

const countTasks = () => {
  const c = { all: tasks.length, pending: 0, in_progress: 0, overdue: 0, completed: 0, declined: 0 } as AnyObj;
  tasks.forEach(t => {
    c[t.status] = (c[t.status] ?? 0) + 1;
  });
  return c;
};

const findTask = (id: string) => tasks.find(t => t.id === id);

// ── Cases (Family Support), expenses, documents ─────────────────────────────
const cases: AnyObj[] = [
  {
    id: 'case-001',
    caseNo: 'MS-2026-000123',
    family: 'Anil Verma',
    status: 'VOLUNTEER_ASSIGNED',
    dateAt: now() + 5 * HOUR,
    place: 'Manikarnika Ghat, Varanasi',
    myTasks: 1,
    team: [],
    contacts: [
      { id: 'case-001-primary', name: 'Anil Verma', relationship: 'Son', phone: '9876543201', mainCoordinator: true, category: 'primary' },
      { id: 'case-001-alternate', name: 'Sunita Verma', relationship: 'Daughter', phone: '9876543202', category: 'alternate' },
    ],
  },
  {
    id: 'case-002',
    caseNo: 'MS-2026-000124',
    family: 'Sita Devi',
    status: 'APPROVED',
    dateAt: now() + 20 * HOUR,
    place: 'Assi Ghat Road, Varanasi',
    myTasks: 1,
    team: [],
    contacts: [
      { id: 'case-002-primary', name: 'Sita Devi', relationship: 'Wife', phone: '9811111111', mainCoordinator: true, category: 'primary' },
    ],
  },
];

const expenses: AnyObj[] = [
  { id: 'exp-1', caseId: 'case-001', kind: 'sewa', title: 'Wood & Samagri', category: 'Ritual Services', amount: 4500, paidAmount: 4500, place: 'Manikarnika Ghat', invoiceNo: 'INV-1001', date: now() - 4 * HOUR, status: 'paid' },
  { id: 'exp-2', caseId: 'case-001', kind: 'sewa', title: 'Ambulance Charges', category: 'Ambulance Service', amount: 1800, paidAmount: 800, place: 'BHU Trauma Centre', invoiceNo: 'INV-1002', date: now() - 6 * HOUR, status: 'partial' },
  { id: 'exp-3', caseId: 'case-002', kind: 'individual', title: 'Travel to Ghat', category: 'Travel', amount: 250, paidAmount: 0, place: 'Varanasi', invoiceNo: 'INV-1003', date: now() - 2 * HOUR, status: 'pending' },
];

const documents: AnyObj[] = [
  { id: 'doc-1', caseId: 'case-001', kind: 'document', name: 'death-certificate.pdf', size: 184320, uri: 'https://example.com/death-certificate.pdf', at: now() - 5 * HOUR, status: 'verified', isShared: true, source: 'office', docNo: 'DC/26-27/11/001', docLabel: 'Death Certificate' },
  { id: 'doc-2', caseId: 'case-001', kind: 'document', name: 'police-noc.pdf', size: 90210, uri: 'https://example.com/police-noc.pdf', at: now() - 4 * HOUR, status: 'verified', isShared: false, source: 'office', docNo: 'NOC/26-27/11/001', docLabel: 'Police NOC' },
];

// ── Notifications ───────────────────────────────────────────────────────────
const notifications: AnyObj[] = [
  { id: 'n1', type: 'assigned', category: 'tasks', title: 'Task Assigned', message: 'A new task has been assigned to you.', task: 'Cremation & Final Rites Assistance', caseId: 'MS-2026-000123', location: 'Manikarnika Ghat, Varanasi', badge: 'Assigned', at: now() - 2 * HOUR, unread: true, taskRef: 'TSK-1001' },
  { id: 'n2', type: 'deadline', category: 'tasks', title: 'Deadline Reminder', message: 'Ambulance task is overdue. Please update it.', task: 'Ambulance & Transport Arrangement', caseId: 'MS-2026-000120', location: 'BHU Trauma Centre, Varanasi', badge: 'Reminder', at: now() - 3 * HOUR, unread: true, taskRef: 'TSK-1003' },
  { id: 'n3', type: 'comment', category: 'messages', title: 'New Comment', message: 'Case manager: please share the family contact.', task: 'Family Coordination & Documents', caseId: 'MS-2026-000124', location: 'Assi Ghat Road, Varanasi', badge: 'New Comment', at: now() - 8 * HOUR, unread: true, taskRef: 'TSK-1002' },
  { id: 'n4', type: 'approved', category: 'tasks', title: 'Task Approved', message: 'Your completed task has been reviewed and closed.', task: 'Final Checklist & Case Completion', caseId: 'MS-2026-000115', location: 'Harishchandra Ghat, Varanasi', badge: 'Closed', at: now() - 26 * HOUR, unread: false, taskRef: 'TSK-1004' },
  { id: 'n5', type: 'changes', category: 'system', title: 'Welcome Volunteer', message: 'Welcome to Moksha Sewa Volunteer. Thank you for serving.', task: '', caseId: '', location: '', badge: 'Update', at: now() - 72 * HOUR, unread: false },
];

const unreadCount = () => notifications.filter(n => n.unread).length;

// ── Live stream ─────────────────────────────────────────────────────────────
const liveRooms: Record<string, AnyObj> = {};
const liveRoom = (caseId: string): AnyObj => {
  if (!liveRooms[caseId]) {
    const c = cases.find(x => x.id === caseId || x.caseNo === caseId);
    liveRooms[caseId] = {
      id: `live-${caseId}`,
      caseId,
      caseNo: c?.caseNo ?? caseId,
      title: 'Cremation Ceremony',
      place: c?.place ?? '',
      status: 'IDLE',
      startedAt: null,
      endedAt: null,
      durationSec: 0,
      totalViewers: 0,
      uniqueViewers: 0,
      likes: 0,
      shares: 0,
      shareUrl: `https://mokshasewa.org/live/${caseId}`,
      webrtcRoomId: `room-${caseId}`,
      comments: [],
      recordedVideoUrl: null,
    };
  }
  return liveRooms[caseId];
};


// ── Router ──────────────────────────────────────────────────────────────────
const uid = () => `${now()}${Math.floor(Math.random() * 1000)}`;
const decode = (v: string) => decodeURIComponent(v);

export async function handleStaticRequest(method: string, rawUrl: string, data?: any): Promise<any> {
  // Tiny delay so loading states look real.
  await new Promise<void>(resolve => setTimeout(resolve, 150));
  const [path, query = ''] = rawUrl.split('?');
  const params = new URLSearchParams(query);
  const m = method.toLowerCase();
  const form = typeof FormData !== 'undefined' && data instanceof FormData;
  const bodyData: AnyObj = form || !data ? {} : data;
  let match: RegExpMatchArray | null;

  // Auth
  if (path === ENDPOINTS.AUTH.SEND_OTP || path === ENDPOINTS.VOLUNTEERS.SEND_OTP) return ok({}, 'OTP sent successfully');
  if (path === ENDPOINTS.AUTH.VERIFY_OTP || path === ENDPOINTS.VOLUNTEERS.VERIFY_OTP) {
    return ok({ user: VOLUNTEER_USER, accessToken: 'static-access-token', refreshToken: 'static-refresh-token' }, 'OTP verified');
  }
  if (path === ENDPOINTS.AUTH.REFRESH_TOKEN) return ok({ accessToken: 'static-access-token', refreshToken: 'static-refresh-token' });
  if (path === ENDPOINTS.AUTH.LOGOUT) return ok({});
  if (path === ENDPOINTS.AUTH.ME || path === ENDPOINTS.USERS.ME) return ok(VOLUNTEER_USER);

  // Tasks
  if (path === ENDPOINTS.TASKS.MY_TASKS) {
    const status = params.get('status');
    const search = (params.get('search') ?? '').toLowerCase();
    let list = tasks.filter(t => (!status || status === 'all' ? true : t.status === status));
    if (search) list = list.filter(t => `${t.title} ${t.description} ${t.sewaId} ${t.location}`.toLowerCase().includes(search));
    return ok({ tasks: list, counts: countTasks() });
  }
  match = path.match(/^\/tasks\/([^/]+)(?:\/(respond|status|step|evidence|submit)(?:\/([^/]+))?)?$/);
  if (match) {
    const task = findTask(decode(match[1]));
    if (!task) throw { status: 404, message: 'Task not found' };
    const action = match[2];
    if (!action) return ok(task);
    if (action === 'respond') {
      task.status = bodyData.action === 'DECLINE' ? 'declined' : task.status;
      return ok(task);
    }
    if (action === 'step' || action === 'status') return ok(task);
    if (action === 'evidence') {
      if (m === 'delete') return ok(task);
      const mediaItem = { id: `m-${uid()}`, kind: bodyData.kind ?? 'photo', url: 'https://example.com/evidence', addedAt: now() };
      return ok({ mediaItem, task });
    }
    if (action === 'submit') {
      task.status = 'completed';
      return ok(task);
    }
  }

  // Cases / expenses / documents
  if (path === ENDPOINTS.CASES.MINE) return ok(cases);
  if (path === ENDPOINTS.CASES.MY_EXPENSES) return ok(expenses);
  match = path.match(/^\/cases\/([^/]+)\/expenses(?:\/([^/]+?))?(\/payment)?$/);
  if (match) {
    const caseId = decode(match[1]);
    const expId = match[2] ? decode(match[2]) : undefined;
    const paymentOnly = Boolean(match[3]);
    const statusOf = (e: AnyObj) => (e.paidAmount >= e.amount ? 'paid' : e.paidAmount > 0 ? 'partial' : 'pending');
    if (!expId && m === 'post') {
      const e = { id: `exp-${uid()}`, caseId, ...bodyData, status: 'pending' };
      e.status = statusOf(e);
      expenses.unshift(e);
      return ok(e);
    }
    const idx = expenses.findIndex(e => e.id === expId);
    if (idx < 0) throw { status: 404, message: 'Expense not found' };
    if (m === 'delete') {
      expenses.splice(idx, 1);
      return ok({});
    }
    expenses[idx] = { ...expenses[idx], ...(paymentOnly ? { paidAmount: bodyData.paidAmount } : bodyData) };
    expenses[idx].status = statusOf(expenses[idx]);
    return ok(expenses[idx]);
  }
  match = path.match(/^\/cases\/([^/]+)\/documents(?:\/([^/]+)\/share)?$/);
  if (match) {
    const caseId = decode(match[1]);
    if (match[2]) {
      const d = documents.find(x => x.id === decode(match![2]));
      if (d) d.isShared = true;
      return ok(d);
    }
    if (m === 'post') {
      const d = { id: `doc-${uid()}`, caseId, kind: 'document', name: 'upload', uri: '', at: now(), status: 'processing', isShared: false, source: 'volunteer' };
      documents.unshift(d);
      return ok(d);
    }
    return ok(documents.filter(d => d.caseId === caseId || d.caseId === caseId));
  }

  // Live stream
  match = path.match(/^\/cases\/([^/]+)\/live(?:\/(start|signal|comments|end))?$/);
  if (match) {
    const room = liveRoom(decode(match[1]));
    const action = match[2];
    if (action === 'start') {
      Object.assign(room, { status: 'LIVE', startedAt: now(), endedAt: null, title: bodyData.streamTitle || room.title, place: bodyData.place || room.place });
    } else if (action === 'end') {
      Object.assign(room, { status: 'ENDED', endedAt: now(), ...bodyData });
    } else if (action === 'comments') {
      const c = { id: `c-${uid()}`, at: now(), ...bodyData };
      room.comments.push(c);
      return ok(c);
    }
    return ok(room);
  }

  // Notifications
  if (path === ENDPOINTS.NOTIFICATIONS.MY_NOTIFICATIONS) {
    const category = params.get('category');
    const list = notifications.filter(n => !category || category === 'all' || n.category === category);
    const counts = {
      all: notifications.length,
      tasks: notifications.filter(n => n.category === 'tasks').length,
      messages: notifications.filter(n => n.category === 'messages').length,
      system: notifications.filter(n => n.category === 'system').length,
    };
    return ok({ items: list, counts, unreadCount: unreadCount(), page: 1, totalPages: 1, total: list.length });
  }
  if (path === ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT) return ok({ unreadCount: unreadCount() });
  if (path === ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ) {
    notifications.forEach(n => (n.unread = false));
    return ok({ modifiedCount: notifications.length });
  }
  if (path === ENDPOINTS.NOTIFICATIONS.REGISTER_DEVICE_TOKEN || path === ENDPOINTS.NOTIFICATIONS.TEST_PUSH) {
    return ok({ success: true });
  }
  match = path.match(/^\/notifications\/([^/]+)(\/read)?$/);
  if (match) {
    const idx = notifications.findIndex(n => n.id === decode(match![1]));
    if (m === 'delete') {
      if (idx >= 0) notifications.splice(idx, 1);
      return ok({});
    }
    if (idx >= 0) notifications[idx].unread = false;
    return ok({ id: match[1], unread: false });
  }

  // Anything else: an empty, successful answer so no screen breaks.
  return ok({});
}
