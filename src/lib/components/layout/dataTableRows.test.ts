/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { compareValues, limitRows, sortRows, visibleRows } from './dataTableRows';

interface Row {
  id: number;
  name: string | null;
  created: string;
  count: number | null;
}

const rows: Row[] = [
  { id: 1, name: 'Doc 10', created: '2026-01-05', count: 3 },
  { id: 2, name: 'doc 2', created: '2026-03-01', count: null },
  { id: 3, name: null, created: '2026-02-11', count: 12 },
  { id: 4, name: 'Alpha', created: '2026-04-20', count: 7 },
  { id: 5, name: 'beta', created: '2026-01-30', count: 1 },
];
const ids = (list: readonly Row[]) => list.map((r) => r.id);

describe('compareValues', () => {
  test('compareValues_WithEmptyValues_ShouldSortThemFirstAndTieThem', () => {
    expect(compareValues(null, 'a')).toBeLessThan(0);
    expect(compareValues('a', undefined)).toBeGreaterThan(0);
    expect(compareValues(null, undefined)).toBe(0);
  });

  test('compareValues_WithNumbers_ShouldCompareBySizeNotAsText', () => {
    expect(compareValues(9, 10)).toBeLessThan(0);
    expect(compareValues(10, 9)).toBeGreaterThan(0);
  });

  test('compareValues_WithText_ShouldReadDigitsAsNumbersAndIgnoreCase', () => {
    expect(compareValues('Doc 2', 'Doc 10')).toBeLessThan(0);
    expect(compareValues('ALPHA', 'alpha')).toBe(0);
  });
});

describe('sortRows', () => {
  test('sortRows_WithKeyAndDirection_ShouldSortAscendingAndDescending', () => {
    expect(ids(sortRows(rows, 'created', 'asc'))).toEqual([1, 5, 3, 2, 4]);
    expect(ids(sortRows(rows, 'created', 'desc'))).toEqual([4, 2, 3, 5, 1]);
  });

  test('sortRows_WhenAscending_ShouldPutEmptyValuesFirst', () => {
    expect(ids(sortRows(rows, 'name', 'asc'))[0]).toBe(3);
    expect(ids(sortRows(rows, 'count', 'asc'))[0]).toBe(2);
  });

  test('sortRows_WithGivenRows_ShouldNeverReorderThem', () => {
    const before = ids(rows);
    sortRows(rows, 'created', 'desc');
    expect(ids(rows)).toEqual(before);
  });

  test('sortRows_WithNoSortKey_ShouldReturnTheRowsAsTheyAre', () => {
    expect(sortRows(rows, null, 'desc')).toBe(rows);
  });
});

describe('limitRows', () => {
  test('limitRows_WithMoreRowsThanMax_ShouldKeepTheFirstMax', () => {
    expect(ids(limitRows(rows, 2))).toEqual([1, 2]);
  });

  test('limitRows_WithNoMoreRowsThanMax_ShouldDrawEveryRow', () => {
    expect(limitRows(rows, 5)).toBe(rows);
    expect(limitRows(rows, 500)).toBe(rows);
  });

  test('limitRows_WithNoUsableLimit_ShouldDrawEveryRow', () => {
    expect(limitRows(rows, undefined)).toBe(rows);
    expect(limitRows(rows, 0)).toBe(rows);
    expect(limitRows(rows, -3)).toBe(rows);
    expect(limitRows(rows, 2.5)).toBe(rows);
    expect(limitRows(rows, Number.NaN)).toBe(rows);
  });
});

describe('visibleRows', () => {
  test('visibleRows_WithNewestFirstAndLimit_ShouldKeepTheNewestNotTheFirstHeld', () => {
    expect(ids(visibleRows(rows, 'created', 'desc', 2))).toEqual([4, 2]);
  });

  test('visibleRows_WithDifferentSort_ShouldCutAfterSortingSoEveryRowIsReachable', () => {
    // WHY: held in id order the first two are 1 and 2; sorted, the oldest two are 1 and 5 and the
    // newest two are 4 and 2.
    expect(ids(visibleRows(rows, 'created', 'asc', 2))).toEqual([1, 5]);
    expect(ids(visibleRows(rows, 'created', 'desc', 2))).toEqual([4, 2]);
    expect(ids(visibleRows(rows, 'name', 'asc', 2))).toEqual([3, 4]);
  });

  test('visibleRows_WithNoSort_ShouldCutTheRowsInTheGivenOrder', () => {
    expect(ids(visibleRows(rows, null, 'asc', 3))).toEqual([1, 2, 3]);
  });

  test('visibleRows_WithLimit_ShouldDifferFromCutThenSorted', () => {
    const cutFirst = ids(sortRows(limitRows(rows, 2), 'created', 'desc'));
    expect(cutFirst).toEqual([2, 1]);
    expect(ids(visibleRows(rows, 'created', 'desc', 2))).not.toEqual(cutFirst);
  });

  test('visibleRows_WithNoLimit_ShouldReturnJustTheSort', () => {
    expect(ids(visibleRows(rows, 'created', 'asc', undefined))).toEqual([1, 5, 3, 2, 4]);
  });

  test('visibleRows_With1200RowsAndLimit500_ShouldSortEveryRowBeforeCutting', () => {
    const many = Array.from({ length: 1200 }, (_, i) => ({ id: i + 1, name: null, created: `d${String(i).padStart(4, '0')}`, count: i }));
    const newest = visibleRows(many, 'created', 'desc', 500);
    expect(newest).toHaveLength(500);
    expect(newest[0].id).toBe(1200);
    expect(newest[499].id).toBe(701);
    const oldest = visibleRows(many, 'created', 'asc', 500);
    expect(oldest[0].id).toBe(1);
    expect(oldest[499].id).toBe(500);
  });
});
