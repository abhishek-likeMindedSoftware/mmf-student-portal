// Typed dates: every date input shows and accepts mm/dd/yyyy; the value stays ISO (yyyy-mm-dd), the format the API takes.
// The same helpers as the console's @mmf/shared (FrontendConsole/src/shared/format/dates.ts) until the packages merge.

/** What an empty date input shows. */
export const US_DATE_PLACEHOLDER = 'mm/dd/yyyy';

const US_DATE = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True for a real calendar date written yyyy-mm-dd. */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** "2009-06-02" → "06/02/2009"; anything that is not an ISO date comes back unchanged. */
export function isoToUsDate(value: string): string {
  const match = ISO_DATE.exec(value);
  return match ? `${match[2] ?? ''}/${match[3] ?? ''}/${match[1] ?? ''}` : value;
}

/** "06/02/2009" → "2009-06-02"; null when the text is not a complete, real date. */
export function usDateToIso(text: string): string | null {
  const match = US_DATE.exec(text.trim());
  if (!match) return null;
  const iso = `${match[3] ?? ''}-${match[1] ?? ''}-${match[2] ?? ''}`;
  return isIsoDate(iso) ? iso : null;
}

const digits = (text: string) => text.replace(/\D/g, '');

/**
 * Tidies what someone typed into mm/dd/yyyy as they go: the slashes appear on their own ("06022009" → "06/02/2009"),
 * and a one-digit month or day followed by a slash gets its zero ("6/2/" → "06/02/").
 */
export function formatTypedUsDate(raw: string): string {
  const parts = raw.split('/');
  let month = digits(parts[0] ?? '');
  let day = digits(parts[1] ?? '');
  let year = digits(parts.slice(2).join(''));
  if (month === '') return '';

  // A slash after one digit means the month (or day) is done: pad it. Extra digits move on to the next part.
  if (parts.length > 1 && month.length === 1) month = `0${month}`;
  if (month.length > 2) [month, day] = [month.slice(0, 2), month.slice(2) + day];
  if (parts.length > 2 && day.length === 1) day = `0${day}`;
  if (day.length > 2) [day, year] = [day.slice(0, 2), day.slice(2) + year];
  year = year.slice(0, 4);

  const hasDay = day.length > 0 || parts.length > 1;
  const hasYear = year.length > 0 || parts.length > 2;
  return `${month}${hasDay ? `/${day}` : ''}${hasYear ? `/${year}` : ''}`;
}
