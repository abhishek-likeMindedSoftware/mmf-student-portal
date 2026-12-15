/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_DEMO: string;
  /** Where the live message channel (SignalR) lives when it is not on the same host as the portal. Empty in development (the dev server proxies /hubs). */
  readonly VITE_HUB_BASE_URL?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
