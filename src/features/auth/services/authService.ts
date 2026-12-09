import { apiClient } from '../../../services/api/apiClient';
import { ENDPOINTS } from '../../../services/api/endpoints';
import { clearStaff, setStaffFromApi } from '../../profile/staff';
import { USE_STATIC_DATA } from '../../../services/api/apiClient';
import { secureStorage } from '../../../services/storage/secureStorage';
import { navigationRef } from '../../../navigation/ref';
import { pushNotificationService } from '../../../services/notifications/pushNotificationService';
import { fetchVolunteerProfile } from '../../volunteer/services/volunteerApiService';

const SESSION_KEY = 'moksha.session';

/**
 * Authentication service: staff sign in with a one-time code sent to their registered mobile number.
 */
/** What the verify-OTP API returns: JWT tokens and the staff user's details. */
export interface OtpLoginResult {
  accessToken: string;
  refreshToken?: string;
  user?: Record<string, any>;
  /** Volunteer record, sent by the /volunteers/auth/* sign-in routes. */
  volunteer?: Record<string, any> | null;
}


/** The user plus the volunteer code as the ID shown on Profile. */
const staffFromResult = (result: OtpLoginResult) =>
  result.user
    ? { ...result.user, employeeId: result.user.employeeId ?? result.volunteer?.code }
    : result.user;

class AuthService {
  /** The login kept in memory and on the phone: tokens and the staff user. */
  private session: OtpLoginResult | null = null;
  /** Set while a dead login is being signed out, so it is done once and no new refresh is tried meanwhile. */
  private expiring = false;

  private async persistSession(): Promise<void> {
    // Static data mode has no real login, so nothing is kept on the phone: the login screen shows every time.
    if (USE_STATIC_DATA) {
      return;
    }
    if (this.session) {
      await secureStorage.set(SESSION_KEY, JSON.stringify(this.session));
    }
  }

  /**
   * Staff login step 1: sends the 6-digit OTP (WhatsApp) to the registered mobile number.
   */
  async sendOtp(phone: string): Promise<{ message?: string }> {
    const response = await apiClient.post(ENDPOINTS.VOLUNTEERS.SEND_OTP, { phone });
    return { message: response.message };
  }

  /**
   * Staff login step 2: verifies the OTP. On success the access token is kept on the API client
   * so every later request is sent with it, and the tokens and staff details are returned.
   */
  async verifyOtp(phone: string, otp: string): Promise<OtpLoginResult> {
    const response = await apiClient.post<OtpLoginResult>(ENDPOINTS.VOLUNTEERS.VERIFY_OTP, { phone, otp });
    return this.completeLogin(response.data, response.message);
  }

  /**
   * Volunteer sign-in with a password (POST /volunteers/auth/login): identifier is email or mobile.
   */
  async loginWithPassword(identifier: string, password: string): Promise<OtpLoginResult> {
    const response = await apiClient.post<OtpLoginResult>(ENDPOINTS.VOLUNTEERS.LOGIN, { identifier, password });
    return this.completeLogin(response.data, response.message);
  }

  /** Shared by OTP and password sign-in: keeps the tokens and staff details, starts push. */
  private async completeLogin(result: OtpLoginResult, message?: string): Promise<OtpLoginResult> {
    if (!result?.accessToken) {
      throw { message: message || 'Login failed. Please try again.' };
    }
    this.session = result;
    apiClient.setAuthToken(result.accessToken);
    setStaffFromApi(staffFromResult(result));
    // Signed in and heading to Home: a tapped notification can now open the Notifications screen.
    pushNotificationService.setAppReady(true);
    // Keep the login on the phone so the app opens straight on Home next time.
    await this.persistSession();
    // The verify response only has the basics; load the full profile (photo, department...) now.
    this.fetchProfile();
    // Initialize push notifications and sync device FCM token with backend
    pushNotificationService
      .init()
      .then(() => pushNotificationService.syncTokenWithBackend())
      .catch(() => {});
    return result;
  }

  /**
   * Brings back the login saved on the phone (tokens and staff details).
   * Returns true when the user is still signed in, so the app can skip the login screens.
   */
  async restoreSession(): Promise<boolean> {
    if (USE_STATIC_DATA) {
      // Also forget any static login saved by an earlier build.
      await secureStorage.remove(SESSION_KEY).catch(() => {});
      return false;
    }
    const saved = await secureStorage.get(SESSION_KEY);
    if (!saved) {
      return false;
    }
    try {
      const session = JSON.parse(saved) as OtpLoginResult;
      if (!session?.accessToken) {
        return false;
      }
      this.session = session;
      apiClient.setAuthToken(session.accessToken);
      setStaffFromApi(session.user);
      // Show the saved details at once, then refresh them from the backend in the background.
      this.fetchProfile();
      // Initialize push notifications and sync device FCM token with backend
      pushNotificationService
      .init()
      .then(() => pushNotificationService.syncTokenWithBackend())
      .catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Loads the signed-in staff member's profile from the backend (GET /users/me): name, photo,
   * employee ID, department, designation. If the access token has expired it is renewed with the
   * refresh token and the request is tried once more. Offline or server errors keep the saved details.
   */
  async fetchProfile(): Promise<void> {
    if (!this.session) {
      return;
    }
    try {
      let response;
      try {
        response = await apiClient.get<Record<string, any>>(ENDPOINTS.USERS.ME);
      } catch (error: any) {
        if (error?.status === 401 && (await this.refreshTokens())) {
          response = await apiClient.get<Record<string, any>>(ENDPOINTS.USERS.ME);
        } else {
          throw error;
        }
      }
      // /users/me is the staff profile: a volunteer has no department or designation there. Those
      // come from the volunteer profile — department is always "Volunteer", designation is the
      // role the office assigned (or the role they asked for while registering).
      const volunteer = await fetchVolunteerProfile().catch(() => null);
      const profile = response.data
        ? {
            ...response.data,
            department: 'Volunteer',
            designation: volunteer?.assignedRole || volunteer?.preferredRole || 'Volunteer',
            employeeId: response.data.employeeId || response.data.sathiId || volunteer?.code,
            avatarUrl: response.data.avatarUrl || volunteer?.avatarUrl,
          }
        : null;
      if (profile && this.session) {
        setStaffFromApi(profile);
        this.session = { ...this.session, user: profile };
        await this.persistSession();
      }
    } catch {
      // Keep showing the saved details.
    }
  }

  /**
   * The access token only lasts about 15 minutes; this gets a new one using the refresh token.
   * If the refresh token itself is no longer valid, the staff member has to log in again.
   */
  async refreshTokens(): Promise<boolean> {
    const refreshToken = this.session?.refreshToken;
    if (!this.session || !refreshToken || this.expiring) {
      return false;
    }
    try {
      const response = await apiClient.post<{ accessToken: string; refreshToken?: string }>(
        ENDPOINTS.AUTH.REFRESH_TOKEN,
        { refreshToken },
      );
      const tokens = response.data;
      if (!tokens?.accessToken) {
        return false;
      }
      this.session = { ...this.session, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken ?? refreshToken };
      apiClient.setAuthToken(tokens.accessToken);
      await this.persistSession();
      return true;
    } catch (error: any) {
      if (error?.status === 400 || error?.status === 401 || error?.status === 403) {
        // Not awaited: signing out calls the API too (device token), and those calls wait for this
        // refresh to finish; awaiting here left every screen loading forever. Run it right after.
        setTimeout(() => {
          this.expireSession().catch(() => undefined);
        }, 0);
      }
      return false;
    }
  }

  /** The saved login is no longer valid: clear it and send the user to the login screen. */
  private async expireSession(): Promise<void> {
    if (this.expiring) {
      return;
    }
    this.expiring = true;
    try {
      await this.logout();
    } finally {
      this.expiring = false;
      if (navigationRef.isReady()) {
        navigationRef.reset({ index: 0, routes: [{ name: 'Login' }] });
      }
    }
  }

  /**
   * Terminate active user session
   */
  async logout(): Promise<void> {
    // Tell the backend to revoke the refresh token, so a copy of it cannot be used after sign-out.
    // Best effort: signing out on the phone must work even offline.
    const refreshToken = this.session?.refreshToken;
    if (refreshToken) {
      await apiClient.post(ENDPOINTS.AUTH.LOGOUT, { refreshToken }).catch(() => undefined);
    }
    // Deactivate push notification token on backend and delete local token
    await pushNotificationService.unregister().catch(() => {});
    this.session = null;
    apiClient.setAuthToken(null);
    clearStaff();
    await secureStorage.remove(SESSION_KEY);
  }
}

export const authService = new AuthService();

// Every API call renews an expired access token through the refresh token before giving up.
apiClient.setTokenRefresher(() => authService.refreshTokens());
