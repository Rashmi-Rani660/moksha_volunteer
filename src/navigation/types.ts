import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import type { CallDirection, CallPerson } from '../features/calling/callData';

export type RootStackParamList = {
  VideoSplash: undefined;
  Splash: undefined;
  LanguageSelect: undefined;
  Login: undefined;
  OtpVerify: { mobileNumber?: string } | undefined;
  Home: undefined;
  Tasks: { caseId?: string } | undefined;
  /** openId: a notification to open at once (a tapped announcement push) */
  Notifications: { openId?: string } | undefined;
  Schedule: undefined;
  Profile: undefined;
  HelpSupport: undefined;
  SystemSettings: undefined;
  Expenses: { caseId?: string } | undefined;
  AddExpense: { kind?: 'sewa' | 'individual'; id?: string; caseId?: string } | undefined;
  PersonalInfo: undefined;
  DepartmentRole: undefined;
  VolunteerProfile: undefined;
  Assignments: undefined;
  AssignmentDetail: { assignmentId: string };
  Messages: { caseId?: string } | undefined;
  FamilySupport: undefined;
  FamilyContacts: { caseId?: string } | undefined;
  CallHistory: { caseId?: string } | undefined;
  SharedDocuments: { caseId?: string } | undefined;
  MyUploads: { caseId?: string } | undefined;
  LiveStream: { caseId?: string } | undefined;
  LiveSummary: undefined;
  /** Either a thread from the Messages list, or a family contact of a case. */
  /** A team chat: from the Messages list (conversationId) or from a contact (userId). */
  Conversation: { conversationId?: string; userId?: string };
  TaskDetails: { taskId: string };
  TaskProgress: { taskId: string; step?: number };
  TaskSummary: { taskId: string };
  TaskSubmitted: { taskId: string };
  TaskResubmitted: { taskId: string };
  EvidenceCamera: { kind: 'photo' | 'video' | 'document' | 'location' };
  /** Team audio call: the screen of the call going on (callManager). With a person + outgoing it places the call. */
  TeamCall: { person?: CallPerson; direction?: CallDirection } | undefined;
  /** Team audio call history (All / Incoming / Outgoing / Missed) */
  TeamCallHistory: undefined;
  /** Recorded team calls with a player */
  CallRecordings: undefined;
  /** A staff member's or volunteer's card with Audio Call and Message */
  TeamContact: { person: CallPerson };
};

export type NavigationProp<T extends keyof RootStackParamList> =
  NativeStackNavigationProp<RootStackParamList, T>;

export type ScreenRouteProp<T extends keyof RootStackParamList> = RouteProp<
  RootStackParamList,
  T
>;
