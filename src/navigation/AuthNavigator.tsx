import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import { VideoSplashScreen } from '../features/auth/screens/VideoSplashScreen';
import { SplashScreen } from '../features/auth/screens/SplashScreen';
import { LanguageSelectScreen } from '../features/language/screens/LanguageSelectScreen';
import { LoginScreen } from '../features/auth/screens/LoginScreen';
import { OtpVerifyScreen } from '../features/auth/screens/OtpVerifyScreen';
import { HomeScreen } from '../features/home/screens/HomeScreen';
import { TasksScreen } from '../features/tasks/screens/TasksScreen';
import { NotificationsScreen } from '../features/notifications/screens/NotificationsScreen';
import { ScheduleScreen } from '../features/schedule/screens/ScheduleScreen';
import { ProfileScreen } from '../features/profile/screens/ProfileScreen';
import { HelpSupportScreen } from '../features/profile/screens/HelpSupportScreen';
import { SystemSettingsScreen } from '../features/profile/screens/SystemSettingsScreen';
import { ExpensesScreen } from '../features/expenses/screens/ExpensesScreen';
import { AddExpenseScreen } from '../features/expenses/screens/AddExpenseScreen';
import { DepartmentRoleScreen, PersonalInfoScreen } from '../features/profile/screens/StaffDetailScreen';
import { VolunteerProfileScreen } from '../features/volunteer/screens/VolunteerProfileScreen';
import { AssignmentsScreen } from '../features/volunteer/screens/AssignmentsScreen';
import { AssignmentDetailScreen } from '../features/volunteer/screens/AssignmentDetailScreen';
import { MessagesScreen } from '../features/messages/screens/MessagesScreen';
import { FamilySupportScreen } from '../features/family/screens/FamilySupportScreen';
import { FamilyContactsScreen } from '../features/family/screens/FamilyContactsScreen';
import { ConversationScreen } from '../features/family/screens/ConversationScreen';
import { CallHistoryScreen } from '../features/family/screens/CallHistoryScreen';
import { SharedDocumentsScreen } from '../features/family/screens/SharedDocumentsScreen';
import { MyUploadsScreen } from '../features/family/screens/MyUploadsScreen';
import { LiveStreamScreen } from '../features/family/screens/LiveStreamScreen';
import { LiveSummaryScreen } from '../features/family/screens/LiveSummaryScreen';
import { requireCases } from '../features/family/components/RequireCases';

/** Family Support screens that need at least one case; they explain themselves when there is none. */
const guarded = {
  FamilySupportScreen: requireCases(FamilySupportScreen),
  CallHistoryScreen: requireCases(CallHistoryScreen),
  SharedDocumentsScreen: requireCases(SharedDocumentsScreen),
  MyUploadsScreen: requireCases(MyUploadsScreen),
  LiveStreamScreen: requireCases(LiveStreamScreen),
  LiveSummaryScreen: requireCases(LiveSummaryScreen),
};
import { TaskDetailsScreen } from '../features/tasks/screens/TaskDetailsScreen';
import { TaskProgressScreen } from '../features/tasks/screens/TaskProgressScreen';
import { TaskSummaryScreen } from '../features/tasks/screens/TaskSummaryScreen';
import { EvidenceCameraScreen } from '../features/tasks/screens/EvidenceCameraScreen';
import { TaskResubmittedScreen, TaskSubmittedScreen } from '../features/tasks/screens/TaskSubmittedScreen';
import { TeamCallScreen } from '../features/calling/screens/TeamCallScreen';
import { TeamCallHistoryScreen } from '../features/calling/screens/TeamCallHistoryScreen';
import { CallRecordingsScreen } from '../features/calling/screens/CallRecordingsScreen';
import { TeamContactScreen } from '../features/calling/screens/TeamContactScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AuthNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="VideoSplash"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#f8fafc' },
      }}
    >
      <Stack.Screen
        name="VideoSplash"
        component={VideoSplashScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="Splash"
        component={SplashScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="LanguageSelect"
        component={LanguageSelectScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="OtpVerify"
        component={OtpVerifyScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="Tasks"
        component={TasksScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="Schedule"
        component={ScheduleScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="HelpSupport"
        component={HelpSupportScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="SystemSettings"
        component={SystemSettingsScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="Expenses"
        component={ExpensesScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="AddExpense"
        component={AddExpenseScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="PersonalInfo"
        component={PersonalInfoScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="VolunteerProfile"
        component={VolunteerProfileScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="Assignments"
        component={AssignmentsScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="AssignmentDetail"
        component={AssignmentDetailScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="DepartmentRole"
        component={DepartmentRoleScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="Messages"
        component={MessagesScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="FamilySupport"
        component={guarded.FamilySupportScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="FamilyContacts"
        component={FamilyContactsScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="Conversation"
        component={ConversationScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="CallHistory"
        component={guarded.CallHistoryScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="SharedDocuments"
        component={guarded.SharedDocumentsScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="MyUploads"
        component={guarded.MyUploadsScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="LiveStream"
        component={guarded.LiveStreamScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="LiveSummary"
        component={guarded.LiveSummaryScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="TaskDetails"
        component={TaskDetailsScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="TaskProgress"
        component={TaskProgressScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="TaskSummary"
        component={TaskSummaryScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="TaskSubmitted"
        component={TaskSubmittedScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="TaskResubmitted"
        component={TaskResubmittedScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="EvidenceCamera"
        component={EvidenceCameraScreen}
        options={{ animation: 'slide_from_bottom' }}
      />
      {/* Team audio calling (WebRTC, src/features/calling/callManager.ts) */}
      <Stack.Screen
        name="TeamCall"
        component={TeamCallScreen}
        options={{ animation: 'fade_from_bottom', gestureEnabled: false, contentStyle: { backgroundColor: '#0E2B66' } }}
      />
      <Stack.Screen
        name="TeamCallHistory"
        component={TeamCallHistoryScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="CallRecordings"
        component={CallRecordingsScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="TeamContact"
        component={TeamContactScreen}
        options={{ animation: 'slide_from_right' }}
      />
    </Stack.Navigator>
  );
};
