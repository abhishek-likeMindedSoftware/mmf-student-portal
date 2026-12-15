import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { tokenStore } from '../auth/tokenStore';
import type { ApiResponse, LoginResponse } from './types';

export interface ApiClientOptions {
  baseUrl: string;
  /** Called when the refresh call fails: the app signs the user out and goes to /login. */
  onSessionExpired: () => void;
}

// /family/* is the guardian's own short session (a cookie from the secure link): a 401 there means the link ended, never a portal sign-in to refresh.
const AUTH_PATHS = ['/auth/family/mymassgov', '/auth/refresh', '/auth/logout', '/auth/demo', '/family/'];
type Retriable = InternalAxiosRequestConfig & { _retried?: boolean };

/**
 * One axios instance for the whole app: adds the bearer token and, after a 401, tries the refresh cookie once and
 * replays the request. Works the same in mock mode (MSW answers the refresh call) and live mode.
 */
export function createApiClient({ baseUrl, onSessionExpired }: ApiClientOptions): AxiosInstance {
  const client = axios.create({ baseURL: baseUrl, withCredentials: true });
  let refreshing: Promise<string | null> | null = null;

  const refresh = (): Promise<string | null> => {
    refreshing ??= axios
      .post<ApiResponse<LoginResponse>>(`${baseUrl}/auth/refresh`, null, { withCredentials: true })
      .then(r => r.data.data?.accessToken ?? null)
      .catch(() => null)
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  };

  client.interceptors.request.use(config => {
    const token = tokenStore.get();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  client.interceptors.response.use(undefined, async error => {
    const config = error.config as Retriable | undefined;
    const isAuthCall = AUTH_PATHS.some(p => config?.url?.startsWith(p));
    if (error.response?.status === 401 && config && !config._retried && !isAuthCall) {
      config._retried = true;
      const token = await refresh();
      if (token) {
        tokenStore.set(token);
        return client(config);
      }
      tokenStore.set(null);
      onSessionExpired();
    }
    return Promise.reject(error);
  });

  return client;
}
