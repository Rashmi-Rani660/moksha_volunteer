import { apiClient } from '../src/services/api/apiClient';

/** Replaces the network with a fake server that only accepts the token "fresh". */
const fakeServer = () => {
  const seen: Array<{ url: string; auth?: string }> = [];
  (apiClient as any).client.defaults.adapter = async (config: any) => {
    seen.push({ url: config.url, auth: config.headers?.Authorization });
    const ok = config.headers?.Authorization === 'Bearer fresh';
    const response = { data: { success: ok, data: { url: config.url } }, status: ok ? 200 : 401, statusText: '', headers: {}, config };
    if (!ok) {
      const error: any = new Error('Request failed with status code 401');
      error.config = config;
      error.response = { ...response, data: { message: 'Invalid or expired token' } };
      throw error;
    }
    return response;
  };
  return seen;
};

describe('apiClient token renewal', () => {
  beforeEach(() => apiClient.setAuthToken('expired'));

  it('renews an expired token once and repeats the request', async () => {
    const seen = fakeServer();
    const refresher = jest.fn(async () => {
      apiClient.setAuthToken('fresh');
      return true;
    });
    apiClient.setTokenRefresher(refresher);

    const res = await apiClient.get<{ url: string }>('/tasks/my-tasks');

    expect(res.data.url).toBe('/tasks/my-tasks');
    expect(refresher).toHaveBeenCalledTimes(1);
    expect(seen.map(s => s.auth)).toEqual(['Bearer expired', 'Bearer fresh']);
  });

  it('runs only one renewal when several requests expire together', async () => {
    fakeServer();
    const refresher = jest.fn(async () => {
      await new Promise<void>(resolve => setTimeout(() => resolve(), 20));
      apiClient.setAuthToken('fresh');
      return true;
    });
    apiClient.setTokenRefresher(refresher);

    const all = await Promise.all([
      apiClient.get('/tasks/my-tasks'),
      apiClient.get('/cases/mine'),
      apiClient.get('/cases/mine/expenses'),
    ]);

    expect(all).toHaveLength(3);
    expect(refresher).toHaveBeenCalledTimes(1);
  });

  it('gives up with the server message when the renewal fails, and never retries auth calls', async () => {
    const seen = fakeServer();
    apiClient.setTokenRefresher(async () => false);

    await expect(apiClient.get('/tasks/my-tasks')).rejects.toMatchObject({ status: 401, message: 'Invalid or expired token' });

    const refresher = jest.fn(async () => true);
    apiClient.setTokenRefresher(refresher);
    seen.length = 0;
    await expect(apiClient.post('/auth/otp/verify', {})).rejects.toMatchObject({ status: 401 });
    expect(refresher).not.toHaveBeenCalled();
    expect(seen).toHaveLength(1);
  });
});
