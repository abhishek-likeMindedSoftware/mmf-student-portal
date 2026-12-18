/** The portal's settings, read once. VITE_ values are compiled into the public bundle, so they never hold secrets. */
const trimSlash = (url: string) => url.replace(/\/+$/, '');

/** Where the API lives when VITE_API_BASE_URL is not set (the dev server proxies it). */
export const DEFAULT_API_BASE_URL = '/api';

/** Map tiles when VITE_MAP_TILE_URL is not set: CARTO Voyager, built on OpenStreetMap data, no key needed. The public tile.openstreetmap.org servers block app traffic. */
export const DEFAULT_MAP_TILE_URL = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
export const DEFAULT_MAP_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

export const env = {
  apiBaseUrl: trimSlash(import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL),
  hubBaseUrl: trimSlash((import.meta.env.VITE_HUB_BASE_URL as string | undefined) ?? ''),
  /** Shows persona buttons and the Demo view menu; the API must also allow demo (Demo:Enabled). */
  demo: import.meta.env.VITE_DEMO === 'true',
  /** Leaflet tile URL template and its required attribution (HTML). */
  mapTileUrl: import.meta.env.VITE_MAP_TILE_URL || DEFAULT_MAP_TILE_URL,
  mapAttribution: import.meta.env.VITE_MAP_ATTRIBUTION || DEFAULT_MAP_ATTRIBUTION,
} as const;

/** The app's name: browser tab titles end with it. */
export const APP_NAME = 'MyMassFuture';
