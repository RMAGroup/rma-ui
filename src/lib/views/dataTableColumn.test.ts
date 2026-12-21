import { describe, expect, test } from 'bun:test';
import { canToggleColumn, cellClass, parseSavedColumns, requiredColumnIds, restoreHiddenColumns, saveColumnChoice, showsColumnToggle, toggleHiddenColumn } from './dataTableColumn';
import type { DataTableColumn } from '$lib/components/layout/DataTable.svelte';
import type { OpenRecordPath } from '$lib/components/shared/OpenRecordLink.svelte';

// WHY: Shipping has no detail route yet, so the Open column's path is cast.
const OPEN_PATH = '/shipments/:id' as unknown as OpenRecordPath;

type Row = { shipmentId: number };

describe('cellClass', () => {
  test('cellClass_WithOpenColumn_ShouldReturnNarrowDtOpenClass', () => {
    const col: DataTableColumn<Row> = { key: 'shipmentId', label: 'Open', open: OPEN_PATH };
    expect(cellClass(col)).toBe('dt-open');
  });

  test('cellClass_WithPlainColumn_ShouldReturnNoDtOpenClass', () => {
    const col: DataTableColumn<Row> = { key: 'shipmentId', label: 'Id' };
    expect(cellClass(col)).toBeUndefined();
  });
});

type Col = DataTableColumn<Row>;
const col = (key: string, extra: Partial<Col> = {}): Col => ({ key: key as keyof Row & string, label: key, ...extra });
const open: Col = col('shipmentId', { open: OPEN_PATH, label: 'Open' });
const ids = (s: Set<string>) => [...s].sort();

const req = (cols: Col[], n?: number) => requiredColumnIds(cols, n);

describe('requiredColumnIds', () => {
  test('requiredColumnIds_WithExplicitRequiredColumn_ShouldRequireIt', () => {
    expect(ids(req([col('a'), col('b', { required: true }), col('c')]))).toEqual(['b']);
  });

  test('requiredColumnIds_WithNoneSet_ShouldRequireFirstNonOpenColumn', () => {
    expect(ids(req([col('a'), col('b')]))).toEqual(['a']);
  });

  test('requiredColumnIds_WithPropN_ShouldRequireFirstNNonOpenColumns', () => {
    expect(ids(req([col('a'), col('b'), col('c')], 2))).toEqual(['a', 'b']);
  });

  test('requiredColumnIds_WithOpenColumn_ShouldNeverRequireOrCountIt', () => {
    expect(ids(req([open, col('a'), col('b')]))).toEqual(['a']);
    expect(ids(req([open, col('a'), col('b')], 2))).toEqual(['a', 'b']);
    expect(ids(req([open, col('a', { required: true })]))).toEqual(['a']);
    expect(ids(req([{ ...open, required: true }, col('a'), col('b')]))).toEqual(['a']);
  });

  test('requiredColumnIds_WithExplicitSet_ShouldOverrideDefaultWithNoImplicitFirstColumn', () => {
    expect(ids(req([col('a'), col('b'), col('c', { required: true })], 2))).toEqual(['c']);
  });

  test('requiredColumnIds_WithNBelowOne_ShouldCountAsOne', () => {
    expect(ids(req([col('a'), col('b')], 0))).toEqual(['a']);
    expect(ids(req([col('a'), col('b')], -3))).toEqual(['a']);
  });

  test('requiredColumnIds_WithFractionalOrNaNN_ShouldRoundDownAndCountNaNAsOne', () => {
    const cols = [col('a'), col('b'), col('c')];
    expect(ids(req(cols, 2.7))).toEqual(['a', 'b']);
    expect(ids(req(cols, 0.5))).toEqual(['a']);
    expect(ids(req(cols, NaN))).toEqual(['a']);
  });

  test('requiredColumnIds_WithEmptyColumnsList_ShouldReturnNoIdsNoGearAndEmptyHiddenSet', () => {
    const none: Col[] = [];
    expect(ids(req(none))).toEqual([]);
    expect(showsColumnToggle(none, req(none))).toBe(false);
    expect(ids(restoreHiddenColumns(none, ['a'], req(none)))).toEqual([]);
  });

  test('requiredColumnIds_WithOnlyOpenColumn_ShouldReturnNone', () => {
    expect(ids(req([open]))).toEqual([]);
  });
});

describe('showsColumnToggle', () => {
  test('showsColumnToggle_WithOneColumn_ShouldShowNoGear', () => {
    const cols = [col('a')];
    expect(showsColumnToggle(cols, req(cols))).toBe(false);
  });

  test('showsColumnToggle_WithOpenColumnPlusOneOther_ShouldShowNoGear', () => {
    const cols = [open, col('a')];
    expect(showsColumnToggle(cols, req(cols))).toBe(false);
  });

  test('showsColumnToggle_WithRequiredAndNonRequiredColumn_ShouldShowGear', () => {
    const cols = [col('a', { required: true }), col('b')];
    expect(showsColumnToggle(cols, req(cols))).toBe(true);
  });

  test('showsColumnToggle_WithOnlyRequiredColumns_ShouldShowNoGear', () => {
    const cols = [col('a', { required: true }), col('b', { required: true })];
    expect(showsColumnToggle(cols, req(cols))).toBe(false);
    const wide = [col('a'), col('b')];
    expect(showsColumnToggle(wide, req(wide, 2))).toBe(false);
  });
});

describe('restoreHiddenColumns', () => {
  const cols = [col('a', { required: true }), col('b', { defaultHidden: true }), col('c')];
  const restore = (c: Col[], saved: string[] | null) => ids(restoreHiddenColumns(c, saved, req(c)));

  test('restoreHiddenColumns_WithNoSavedChoice_ShouldStartFromDefaultHidden', () => {
    expect(restore(cols, null)).toEqual(['b']);
  });

  test('restoreHiddenColumns_WithSavedChoiceEvenEmpty_ShouldReplaceDefaults', () => {
    expect(restore(cols, [])).toEqual([]);
    expect(restore(cols, ['c'])).toEqual(['c']);
  });

  test('restoreHiddenColumns_WithStaleOpenOrRequiredIdsSaved_ShouldDropThem', () => {
    expect(restore([open, ...cols], ['gone', 'shipmentId', 'a', 'c'])).toEqual(['c']);
  });

  test('restoreHiddenColumns_WithSavedColumnNowRequired_ShouldIgnoreIt', () => {
    const now = [col('a'), col('b')];
    expect(restore(now, ['a', 'b'])).toEqual(['b']);
  });

  test('restoreHiddenColumns_WithDefaultHiddenOnRequiredColumn_ShouldIgnoreIt', () => {
    const c = [col('a', { required: true, defaultHidden: true }), col('b')];
    expect(restore(c, null)).toEqual([]);
    const implicit = [col('a', { defaultHidden: true }), col('b', { defaultHidden: true })];
    expect(restore(implicit, null)).toEqual(['b']);
  });

  test('restoreHiddenColumns_WithPropN_ShouldProtectMoreLeadingColumns', () => {
    const c = [col('a', { defaultHidden: true }), col('b', { defaultHidden: true }), col('c', { defaultHidden: true })];
    expect(ids(restoreHiddenColumns(c, null, req(c, 2)))).toEqual(['c']);
  });

  test('restoreHiddenColumns_WhenColumnSetSwapsUnderOneSavedChoice_ShouldCountOnlyCurrentColumns', () => {
    const setOne = [col('name', { required: true }), col('x'), col('y')];
    const setTwo = [col('name', { required: true }), col('y'), col('z')];
    const saved = ['x', 'y'];
    expect(restore(setOne, saved)).toEqual(['x', 'y']);
    expect(restore(setTwo, saved)).toEqual(['y']);
    expect(restore(setTwo, ['y', 'z'])).toEqual(['y', 'z']);
  });
});

describe('canToggleColumn', () => {
  const cols = [col('a', { required: true }), col('b'), col('c')];
  const required = req(cols);

  test('canToggleColumn_WithRequiredColumn_ShouldReturnFalse', () => {
    expect(canToggleColumn(required, cols[0])).toBe(false);
  });

  test('canToggleColumn_WithNonRequiredColumn_ShouldReturnTrue', () => {
    expect(canToggleColumn(required, cols[1])).toBe(true);
  });

  test('canToggleColumn_WithOpenColumn_ShouldReturnFalse', () => {
    expect(canToggleColumn(required, open)).toBe(false);
  });
});

describe('toggleHiddenColumn', () => {
  const cols = [col('a', { required: true }), col('b'), col('c')];
  const required = req(cols);

  test('toggleHiddenColumn_WithVisibleOrHiddenColumn_ShouldHideOrShowIt', () => {
    expect(ids(toggleHiddenColumn(required, new Set(), cols[1], false)!)).toEqual(['b']);
    expect(ids(toggleHiddenColumn(required, new Set(['b']), cols[1], false)!)).toEqual([]);
  });

  test('toggleHiddenColumn_WithRequiredColumn_ShouldReturnNull', () => {
    expect(toggleHiddenColumn(required, new Set(), cols[0], false)).toBeNull();
  });

  test('toggleHiddenColumn_WhenShowAllIsOn_ShouldApplyToShownColumnsNotSavedView', () => {
    expect(ids(toggleHiddenColumn(required, new Set(['b']), cols[2], true)!)).toEqual(['c']);
  });
});

const savedCols = [col('vendor', { required: true }), col('email'), col('type', { defaultHidden: true }), col('links', { defaultHidden: true })];
const restoreSaved = (c: Col[], raw: string | null) => {
  const saved = parseSavedColumns(raw);
  if (saved === 'invalid') throw new Error('invalid');
  return ids(restoreHiddenColumns(c, saved?.hidden ?? null, req(c), saved ? saved.known : undefined));
};
const storeSaved = (c: Col[], hidden: string[], previous = null as ReturnType<typeof saveColumnChoice> | null) =>
  JSON.stringify(saveColumnChoice(c, req(c), previous, new Set(hidden)));

test('parseSavedColumns_WithNothingSaved_ShouldHideDefaultHiddenColumns', () => {
  expect(restoreSaved(savedCols, null)).toEqual(['links', 'type']);
});

test('parseSavedColumns_WithOldSavedArray_ShouldGiveLaterColumnsTheirDefaultHidden', () => {
  expect(restoreSaved(savedCols, JSON.stringify(['email']))).toEqual(['email', 'links', 'type']);
  expect(parseSavedColumns(JSON.stringify(['email']))).toEqual({ hidden: ['email'], known: null });
});

test('saveColumnChoice_WithColumnChosenToShow_ShouldKeepItShownOnceKnown', () => {
  expect(restoreSaved(savedCols, storeSaved(savedCols, ['email']))).toEqual(['email']);
});

test('saveColumnChoice_WhenColumnAddedAfterSave_ShouldTakeItsDefaultHiddenAndKeepOtherChoices', () => {
  const before = [col('a', { required: true }), col('email'), col('type', { defaultHidden: true })];
  const saved = storeSaved(before, []);
  const after = [...before, col('createdBy', { defaultHidden: true }), col('phone')];
  expect(restoreSaved(after, saved)).toEqual(['createdBy']);
});

test('saveColumnChoice_WithAnotherColumnSetUnderSameName_ShouldKeepItsIdsAndKnownColumns', () => {
  const first = storeSaved(savedCols, ['email']);
  const other = [col('x', { required: true }), col('y')];
  const next = saveColumnChoice(other, req(other), parseSavedColumns(first) as never, new Set(['y']));
  expect(next.hidden.sort()).toEqual(['email', 'y']);
  expect(next.known?.sort()).toEqual(['email', 'links', 'type', 'y']);
});

test('parseSavedColumns_WithJunkOrEmpty_ShouldReturnInvalidOrNull', () => {
  expect(parseSavedColumns('not json')).toBe('invalid');
  expect(parseSavedColumns('{"x":1}')).toBe('invalid');
  expect(parseSavedColumns(null)).toBeNull();
});
