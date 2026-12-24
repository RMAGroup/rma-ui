// WHY: a day is typed and shown as YYYY-MM-DD everywhere. The browser's own date box follows the
// computer's settings, so the same day would read differently on two desks.
export const DAY_FORMAT = 'YYYY-MM-DD';

const WRITTEN_DAY = /^(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})$/;
const EIGHT_DIGITS = /^(\d{4})(\d{2})(\d{2})$/;

export function isDay(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const day = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === text;
}

/** WHY: 2026/12/7 and 20261207 can only mean one day; anything else is left as typed, to be corrected. */
export function tidyDay(text: string): string {
  const typed = text.trim();
  const parts = WRITTEN_DAY.exec(typed) ?? EIGHT_DIGITS.exec(typed);
  if (!parts) return typed;
  const [, year, month, day] = parts;
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

/** WHY: an empty end is open, so a range may have one day, two or none. */
export function dayRangeProblem(from: string, to: string): string {
  if ((from !== '' && !isDay(from)) || (to !== '' && !isDay(to))) return `Use ${DAY_FORMAT}`;
  return from !== '' && to !== '' && from > to ? 'From is after To' : '';
}
