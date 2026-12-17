import { createApiClient } from '@shared';
import { env } from '../config/env';

/** Fired when a refresh fails: the session provider signs the user out and sends them to /login. */
export const SESSION_EXPIRED_EVENT = 'mmf:session-expired';

export const apiClient = createApiClient({
  baseUrl: env.apiBaseUrl,
  onSessionExpired: () => window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT)),
});
