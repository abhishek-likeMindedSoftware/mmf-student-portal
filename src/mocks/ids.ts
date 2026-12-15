export const newId = (): string => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `id-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`);
export const nowIso = (): string => new Date().toISOString();
export const addHours = (iso: string, h: number): string => new Date(new Date(iso).getTime() + h * 3_600_000).toISOString();
export const addDays = (iso: string, d: number): string => addHours(iso, d * 24);
export const toDate = (iso: string): string => iso.slice(0, 10);
