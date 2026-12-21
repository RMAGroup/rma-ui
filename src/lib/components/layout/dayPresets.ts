// WHY: one dropdown of named ranges keeps a date filter as narrow as the other dropdowns, so a list's
// title, count and filters fit one line on a laptop; the two day boxes show only for a chosen range.

export const ANY_DAYS = 'any';
export const CHOSEN_DAYS = 'chosen';

export interface DayPreset {
  value: string;
  label: string;
  from: string;
  to: string;
}

/** WHY: a past column (Created) looks back from today; an ahead column (ETA) looks forward. */
export function dayPresets(ahead: boolean, today: Date): DayPreset[] {
  const day = (offset: number) => isoDay(new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset));
  const monthStart = isoDay(new Date(today.getFullYear(), today.getMonth(), 1));
  const monthEnd = isoDay(new Date(today.getFullYear(), today.getMonth() + 1, 0));
  if (ahead) {
    return [
      { value: 'next7', label: 'Next 7 days', from: day(0), to: day(6) },
      { value: 'next30', label: 'Next 30 days', from: day(0), to: day(29) },
      { value: 'month', label: 'This month', from: monthStart, to: monthEnd },
    ];
  }
  return [
    { value: 'last7', label: 'Last 7 days', from: day(-6), to: day(0) },
    { value: 'last30', label: 'Last 30 days', from: day(-29), to: day(0) },
    { value: 'month', label: 'This month', from: monthStart, to: day(0) },
    { value: 'year', label: 'This year', from: isoDay(new Date(today.getFullYear(), 0, 1)), to: day(0) },
  ];
}

export function dayChoiceItems(presets: readonly DayPreset[]): { value: string; label: string }[] {
  return [
    { value: ANY_DAYS, label: 'Any day' },
    ...presets.map(({ value, label }) => ({ value, label })),
    { value: CHOSEN_DAYS, label: 'Choose days…' },
  ];
}

/** WHY: a range typed into the boxes that happens to equal a preset reads as that preset. */
export function dayChoiceOf(presets: readonly DayPreset[], from: string, to: string): string {
  if (from === '' && to === '') return ANY_DAYS;
  return presets.find((p) => p.from === from && p.to === to)?.value ?? CHOSEN_DAYS;
}

function isoDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
