// WHY: lowercase format tokens are deliberate: they read as display patterns, not date-fns code.

export type DateFormat =
  | 'yyyy-mm'
  | 'yyyy-mm-dd'
  | 'yyyy-mm-dd hh:mm'
  | 'yyyy-mm-dd hh:mm:ss'
  | 'compact'
  | 'hh:mm';

/** CONTRACT(Browser): native Date getters return local values, so UTC to local is implicit. */
export function formatServerDate(
  utcIso: string | null | undefined,
  format: DateFormat = 'yyyy-mm-dd hh:mm',
  /** WHY: only a test passes it. */
  now: Date = new Date(),
): string {
  if (!utcIso) return '';
  const date = new Date(utcIso);
  if (isNaN(date.getTime())) return '';

  const pad = (n: number) => String(n).padStart(2, '0');
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const mi = pad(date.getMinutes());
  const ss = pad(date.getSeconds());

  switch (format) {
    case 'yyyy-mm':
      return `${yyyy}-${mm}`;
    case 'yyyy-mm-dd':
      return `${yyyy}-${mm}-${dd}`;
    case 'yyyy-mm-dd hh:mm':
      return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
    case 'yyyy-mm-dd hh:mm:ss':
      return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`;
    case 'compact':
      // WHY: this year the year is understood, so the time shows; any other year the year must show and
      // the time gives way, so an earlier year's date is never read as this year's.
      return yyyy === now.getFullYear() ? `${mm}-${dd} ${hh}:${mi}` : `${yyyy}-${mm}-${dd}`;
    case 'hh:mm':
      return `${hh}:${mi}`;
  }
}

export function clientTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

/** WHY: fixed width (`ddd hh:mm`) so durations line up; days pad to 3 digits and never truncate. */
export function formatElapsed(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes < 0) minutes = 0;
  const totalMins = Math.floor(minutes);
  const days = Math.floor(totalMins / 1440);
  const hours = Math.floor((totalMins % 1440) / 60);
  const mins = totalMins % 60;
  const dd = String(days).padStart(3, '0');
  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  return `${dd} ${hh}:${mm}`;
}

/** WHY: computed once at call time, not a ticking clock: a snapshot list shows the time as of load. */
export function timeAgo(utcIso: string | null | undefined): string {
  if (!utcIso) return '';
  const date = new Date(utcIso);
  if (isNaN(date.getTime())) return '';

  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return 'now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

/** WHY: when `clipped`, callers add a `title` with the full value so it stays readable on hover. */
export function truncateText(value: unknown, n: number): { display: string; clipped: boolean } {
  if (typeof value !== 'string' || value.length <= n) {
    return { display: String(value ?? ''), clipped: false };
  }
  return { display: value.slice(0, n) + '..', clipped: true };
}

/** CONTRACT(Logistics): a typed day (a trip's departure or arrival) is the day operators entered at
 *  the place, with no time zone, so it is read from the text and never moved into the browser's. */
export function typedDay(value: string | null | undefined): string {
  return /^\d{4}-\d{2}-\d{2}/.exec(value ?? '')?.[0] ?? '';
}

/** CONTRACT(Logistics): a typed local time (a job's pickup or delivery) is read from the text like a
 *  typed day; most are midnight, which means "that day", so the time shows only when one was typed. */
export function typedDayAndTime(value: string | null | undefined): string {
  const day = typedDay(value);
  const time = /^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})/.exec(value ?? '')?.[1];
  return day && time && time !== '00:00' ? `${day} ${time}` : day;
}
