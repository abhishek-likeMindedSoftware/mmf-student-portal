/** The portal's settings, read once. VITE_ values are compiled into the public bundle, so they never hold secrets. */
const trimSlash = (url: string) => url.replace(/\/+$/, '');

/** Where the API lives when VITE_API_BASE_URL is not set (the dev server proxies it). */
export const DEFAULT_API_BASE_URL = '/api';

export const env = {
  apiBaseUrl: trimSlash(import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL),
  hubBaseUrl: trimSlash((import.meta.env.VITE_HUB_BASE_URL as string | undefined) ?? ''),
  /** Shows persona buttons and the Demo view menu; the API must also allow demo (Demo:Enabled). */
  demo: import.meta.env.VITE_DEMO === 'true',
} as const;

/** The app's name: browser tab titles end with it. */
export const APP_NAME = 'MyMassFuture';
