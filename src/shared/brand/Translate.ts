/** The shape of i18next's `t` that shared components need. Apps pass their own; the default returns the English text. */
export type Translate = (key: string, fallback: string, options?: Record<string, unknown>) => string;
export const english: Translate = (_key, fallback, options) => fallback.replace(/\{\{(\w+)\}\}/g, (_, k: string) => String(options?.[k] ?? ''));
