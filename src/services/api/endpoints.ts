// Local development (backend on port 5003):
// Physical device on the same Wi-Fi as the Mac: 'http://192.168.0.119:5003/api/v1'
// iOS Simulator:    'http://localhost:5003/api/v1'
// Android Emulator: 'http://10.0.2.2:5003/api/v1'
// export const API_BASE_URL = 'http://192.168.0.128:5003/api/v1';
// TEMPORARY test build: backend on a laptop through ngrok (changes every time ngrok restarts). NOT for main.
// export const API_BASE_URL = 'https://mariel-rewarding-nonspuriously.ngrok-free.dev/api/v1';
export const API_BASE_URL = 'https://api.mokshasewa.org/api/v1';
// export const API_BASE_URL = 'http://192.168.0.105:5003/api/v1';
// LOCAL USB test (adb reverse tcp:5003 tcp:5003):
// export const API_BASE_URL = 'http://localhost:5003/api/v1';

export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    SEND_OTP: '/auth/otp/send',
    VERIFY_OTP: '/auth/otp/verify',
    REGISTER: '/auth/register',
    FORGOT_PASSWORD: '/auth/forgot-password',
    REFRESH_TOKEN: '/auth/refresh-token',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
  },
  USERS: {
    /** The signed-in user's full profile: name, photo, employee ID, department, designation. */
    ME: '/users/me',
    /** PUT: update the signed-in user's name / email. */
    UPDATE_ME: '/users/me',
  },
  VOLUNTEERS: {
    /** Volunteer-only sign-in (rejects numbers that are not registered volunteers). */
    SEND_OTP: '/volunteers/auth/send-otp',
    VERIFY_OTP: '/volunteers/auth/verify-otp',
    LOGIN: '/volunteers/auth/login',
    /** GET / PATCH: the volunteer's own record (city, address, skills, preferences, availability). */
    ME: '/volunteers/me',
    AVAILABILITY: '/volunteers/me/availability',
    ASSIGNMENTS: '/volunteers/me/assignments',
    ASSIGNMENT: (id: string) => `/volunteers/me/assignments/${encodeURIComponent(id)}`,
    ASSIGNMENT_DOCUMENTS: (id: string) => `/volunteers/me/assignments/${encodeURIComponent(id)}/documents`,
    ASSIGNMENT_RESPOND: (id: string) => `/volunteers/me/assignments/${encodeURIComponent(id)}/respond`,
  },
  SYNC: {
    /** Sends work saved while offline (expenses, document refs, task steps) in one go. */
    OFFLINE_BATCH: '/sync/offline-batch',
  },
  SERVICES: {
    LIST: '/services',
    DETAILS: (id: string) => `/services/${id}`,
  },
  TASKS: {
    MY_TASKS: '/tasks/my-tasks',
    DETAIL: (id: string) => `/tasks/${id}`,
    RESPOND: (id: string) => `/tasks/${id}/respond`,
    UPDATE_STATUS: (id: string) => `/tasks/${id}/status`,
    UPDATE_STEP: (id: string) => `/tasks/${id}/step`,
    EVIDENCE: (id: string) => `/tasks/${id}/evidence`,
    EVIDENCE_ITEM: (id: string, mediaId: string) => `/tasks/${id}/evidence/${mediaId}`,
    SUBMIT: (id: string) => `/tasks/${id}/submit`,
  },
  CASES: {
    /** Cases the signed-in volunteer holds a task for (family contacts included). */
    MINE: '/cases/mine',
    MY_EXPENSES: '/cases/mine/expenses',
    EXPENSES: (caseId: string) => `/cases/${caseId}/expenses`,
    EXPENSE: (caseId: string, expenseId: string) => `/cases/${caseId}/expenses/${expenseId}`,
    EXPENSE_PAYMENT: (caseId: string, expenseId: string) => `/cases/${caseId}/expenses/${expenseId}/payment`,
    DOCUMENTS: (caseId: string) => `/cases/${encodeURIComponent(caseId)}/documents`,
  },
  NOTIFICATIONS: {
    MY_NOTIFICATIONS: '/notifications/my-notifications',
    UNREAD_COUNT: '/notifications/unread-count',
    MARK_READ: (id: string) => `/notifications/${id}/read`,
    MARK_ALL_READ: '/notifications/mark-all-read',
    DELETE: (id: string) => `/notifications/${id}`,
    REGISTER_DEVICE_TOKEN: '/notifications/device-token',
    UNREGISTER_DEVICE_TOKEN: '/notifications/device-token',
    TEST_PUSH: '/notifications/test-push',
  },
  LIVESTREAM: {
    START: (caseId: string) => `/cases/${encodeURIComponent(caseId)}/live/start`,
    ROOM: (caseId: string) => `/cases/${encodeURIComponent(caseId)}/live`,
    SIGNAL: (caseId: string) => `/cases/${encodeURIComponent(caseId)}/live/signal`,
    COMMENTS: (caseId: string) => `/cases/${encodeURIComponent(caseId)}/live/comments`,
    END: (caseId: string) => `/cases/${encodeURIComponent(caseId)}/live/end`,
  },
} as const;
