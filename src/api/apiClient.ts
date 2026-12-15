import { createApiClient } from '@shared';

/** Fired when a refresh fails: the session provider signs the user out and sends them to /login. */
export const SESSION_EXPIRED_EVENT = 'mmf:session-expired';

export const apiClient = createApiClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api',
  onSessionExpired: () => window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT)),
});
