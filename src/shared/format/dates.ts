/** Every time is shown in Eastern Time (plan 8.1). */
export const ET = 'America/New_York';

const parse = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00Z`) : new Date(v));

export const formatDate = (v: string | null | undefined, locale = 'en-US'): string =>
  v
    ? parse(v).toLocaleDateString(locale, {
        timeZone: /^\d{4}-\d{2}-\d{2}$/.test(v) ? 'UTC' : ET,
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

/** "Mar 14, 2027, 11:22 AM ET" */
export const formatDateTime = (v: string | null | undefined, locale = 'en-US'): string =>
  v
    ? `${new Date(v).toLocaleString(locale, {
        timeZone: ET,
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })} ET`
    : '';

export const formatTime = (v: string | null | undefined, locale = 'en-US'): string =>
  v ? new Date(v).toLocaleTimeString(locale, { timeZone: ET, hour: 'numeric', minute: '2-digit' }) : '';

/** Whole days from now to a deadline, never negative. */
export const daysUntil = (deadline: string, now: Date = new Date()): number =>
  Math.max(0, Math.ceil((new Date(deadline).getTime() - now.getTime()) / 86_400_000));
