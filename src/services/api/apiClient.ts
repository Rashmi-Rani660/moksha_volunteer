import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { API_BASE_URL } from './endpoints';
import { handleStaticRequest } from './staticApi';

/**
 * Static data mode: no network at all, every request is answered from sample data (see staticApi.ts).
 * Set to false when the real backend is wired in.
 */
export const USE_STATIC_DATA = false;

export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  message?: string;
  errors?: Record<string, string[]>;
}

/**
 * Reads (GET) are cheap and safe to repeat. Right after the phone wakes the app from a notification the
 * network is often not ready yet, so a read can hang. Give each try a short time and try again a few
 * times instead of leaving the screen loading for the full 60 seconds.
 */
const READ_TIMEOUT_MS = 10000;
const READ_NETWORK_RETRIES = 3;
const READ_RETRY_DELAY_MS = 1000;

class ApiClient {
  private client: AxiosInstance;
  private authToken: string | null = null;
  private authListeners = new Set<(token: string | null) => void>();
  /** Renews the access token; set by the auth service. Returns true when a new token is now in use. */
  private tokenRefresher: (() => Promise<boolean>) | null = null;
  /** One refresh at a time: the backend rotates refresh tokens, so two at once would log the user out. */
  private refreshing: Promise<boolean> | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 60000,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        if (this.authToken && config.headers) {
          config.headers.Authorization = `Bearer ${this.authToken}`;
        }
        if ((config.method ?? 'get').toLowerCase() === 'get') {
          config.timeout = Math.min(config.timeout ?? READ_TIMEOUT_MS, READ_TIMEOUT_MS);
        }
        return config;
      },
      error => Promise.reject(error),
    );

    this.client.interceptors.response.use(
      (response: AxiosResponse) => response,
      error => {
        // No answer at all (network not ready, timeout): repeat a read a few times before giving up.
        const failed = error.config as (InternalAxiosRequestConfig & { _networkRetries?: number }) | undefined;
        if (
          failed &&
          !error.response &&
          (failed.method ?? 'get').toLowerCase() === 'get' &&
          (failed._networkRetries ?? 0) < READ_NETWORK_RETRIES
        ) {
          failed._networkRetries = (failed._networkRetries ?? 0) + 1;
          const wait = READ_RETRY_DELAY_MS * failed._networkRetries;
          return new Promise<void>(resolve => setTimeout(resolve, wait)).then(() => this.client.request(failed));
        }

        const customError = {
          message:
            error.response?.data?.message ||
            error.message ||
            'A network error occurred. Please try again.',
          status: error.response?.status,
          data: error.response?.data,
        };

        // The access token lasts only a few minutes: renew it once and repeat the request, so the
        // user never notices. Sign-in / refresh calls themselves are never retried.
        const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
        const isAuthCall = (original?.url ?? '').includes('/auth/');
        if (error.response?.status === 401 && original && !original._retried && !isAuthCall && this.tokenRefresher) {
          original._retried = true;
          return this.refreshOnce().then(renewed =>
            renewed ? this.client.request(original) : Promise.reject(customError),
          );
        }
        return Promise.reject(customError);
      },
    );
  }

  public setAuthToken(token: string | null): void {
    this.authToken = token;
    this.authListeners.forEach(listener => listener(token));
  }

  public setTokenRefresher(refresher: () => Promise<boolean>): void {
    this.tokenRefresher = refresher;
  }

  private refreshOnce(): Promise<boolean> {
    if (!this.refreshing) {
      const run = this.tokenRefresher ? this.tokenRefresher() : Promise.resolve(false);
      this.refreshing = run.catch(() => false).finally(() => {
        this.refreshing = null;
      });
    }
    return this.refreshing;
  }

  /** The signed-in access token (for the chat socket), or null. */
  public getAuthToken(): string | null {
    return this.authToken;
  }

  public hasAuthToken(): boolean {
    return this.authToken !== null;
  }

  /** Runs `listener` whenever the signed-in token changes (login, restore, logout). */
  public onAuthTokenChange(listener: (token: string | null) => void): () => void {
    this.authListeners.add(listener);
    return () => {
      this.authListeners.delete(listener);
    };
  }

  public get<T>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    if (USE_STATIC_DATA) {
      return handleStaticRequest('get', url);
    }
    return this.client.get(url, config).then(res => res.data);
  }

  public post<T>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig,
  ): Promise<ApiResponse<T>> {
    if (USE_STATIC_DATA) {
      return handleStaticRequest('post', url, data);
    }
    return this.client.post(url, data, config).then(res => res.data);
  }

  public put<T>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig,
  ): Promise<ApiResponse<T>> {
    if (USE_STATIC_DATA) {
      return handleStaticRequest('put', url, data);
    }
    return this.client.put(url, data, config).then(res => res.data);
  }

  public patch<T>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig,
  ): Promise<ApiResponse<T>> {
    if (USE_STATIC_DATA) {
      return handleStaticRequest('patch', url, data);
    }
    return this.client.patch(url, data, config).then(res => res.data);
  }

  public delete<T>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    if (USE_STATIC_DATA) {
      return handleStaticRequest('delete', url);
    }
    return this.client.delete(url, config).then(res => res.data);
  }
}

export const apiClient = new ApiClient();
