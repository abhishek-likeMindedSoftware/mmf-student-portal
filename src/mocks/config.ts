/** Mock server settings, read from the Vite env (see .env.example). */
export const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';
export const LATENCY_MS = Number(import.meta.env.VITE_MOCK_LATENCY_MS ?? 300);
export const DEMO_PASSWORD = 'Demo!2027';
export const DB_STORAGE_KEY = 'mmf-mock-db';
export const SESSION_STORAGE_KEY = 'mmf-mock-session';
