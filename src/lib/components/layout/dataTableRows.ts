// INVARIANT(dataTableRows.test.ts): sort FIRST, cut SECOND, so a list that draws only the newest N
// still lets a sort reach rows the cut would otherwise have dropped.

import type { SortDir } from '$lib/views/dataTableColumn';

export function compareValues(a: unknown, b: unknown): number {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

export function sortRows<T extends object>(
  rows: readonly T[],
  key: (keyof T & string) | null,
  direction: SortDir,
): readonly T[] {
  if (!key) return rows;
  const dir = direction === 'asc' ? 1 : -1;
  return [...rows].sort((x, y) => dir * compareValues(x[key], y[key]));
}

/** WHY: a wrong limit never hides rows. */
export function limitRows<T>(sorted: readonly T[], max: number | undefined): readonly T[] {
  if (max === undefined || !Number.isInteger(max) || max < 1) return sorted;
  return sorted.length > max ? sorted.slice(0, max) : sorted;
}

export function visibleRows<T extends object>(
  rows: readonly T[],
  key: (keyof T & string) | null,
  direction: SortDir,
  max: number | undefined,
): readonly T[] {
  return limitRows(sortRows(rows, key, direction), max);
}
