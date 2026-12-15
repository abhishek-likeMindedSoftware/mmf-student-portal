import { DB_STORAGE_KEY, SESSION_STORAGE_KEY } from './config';
import type { MockDb } from './db.types';
import { buildSeed, DB_VERSION, type MayaState } from './seed';

/**
 * In-memory mock database, saved to localStorage (so a new tab keeps the demo session) after every write so a refresh and a persona switch keep the story
 * going (plan 9.2). Handlers read with `db()` and write with `mutate()`.
 */
let state: MockDb | null = null;

function load(): MockDb {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MockDb;
      if (parsed.version === DB_VERSION) return parsed;
    }
  } catch {
    /* fall through to a fresh seed */
  }
  return buildSeed('claimed');
}

export const db = (): MockDb => (state ??= load());

export const save = (): void => {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db()));
  } catch {
    /* storage full or blocked: the demo keeps working from memory */
  }
};

/** Run a change and persist it. Returns whatever the change returns. */
export function mutate<T>(change: (d: MockDb) => T): T {
  const result = change(db());
  save();
  return result;
}

export function resetDb(mayaState: MayaState = 'claimed'): void {
  const dev = state?.dev;
  state = buildSeed(mayaState);
  if (dev) state.dev = { ...dev, failNextRequest: false };
  localStorage.removeItem(SESSION_STORAGE_KEY);
  save();
}

/** The mock stand-in for the HttpOnly refresh cookie (plan 9.2). */
export const session = {
  get: (): string | null => localStorage.getItem(SESSION_STORAGE_KEY),
  set: (userId: string | null) => (userId ? localStorage.setItem(SESSION_STORAGE_KEY, userId) : localStorage.removeItem(SESSION_STORAGE_KEY)),
};
