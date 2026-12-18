/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_DEMO: string;
  /** Where the live message channel (SignalR) lives when it is not on the same host as the portal. Empty in development (the dev server proxies /hubs). */
  readonly VITE_HUB_BASE_URL?: string;
  /** Leaflet tile URL template for the Explore map. Empty uses the default in config/env.ts. */
  readonly VITE_MAP_TILE_URL?: string;
  /** Attribution (HTML) the tile provider requires. Empty uses the default in config/env.ts. */
  readonly VITE_MAP_ATTRIBUTION?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
