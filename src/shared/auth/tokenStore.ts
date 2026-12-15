/**
 * The access token lives in memory only (plan 7.1). A refresh on page load gets a new one from the HttpOnly cookie.
 * In staff preview mode the preview token takes the same slot.
 */
let accessToken: string | null = null;
const listeners = new Set<(t: string | null) => void>();

export const tokenStore = {
  get: () => accessToken,
  set(token: string | null) {
    accessToken = token;
    listeners.forEach(l => l(token));
  },
  subscribe(listener: (t: string | null) => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
