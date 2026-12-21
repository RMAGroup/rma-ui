/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import type { DataTableColumn } from './DataTable.svelte';
import type { OpenRecordPath } from '$lib/components/shared/OpenRecordLink.svelte';
import {
  badgeTokens,
  cellClass,
  colId,
  groupHeadClass,
  groupSpans,
  groupStartIds,
  headerClass,
  pinnedColumnId,
  pinnedTitle,
  tableLayout,
  truncateLimit,
} from '$lib/views/dataTableColumn';

interface Row {
  vendor: string;
  company: string;
  changed: string;
  by: string;
  account: string;
  bank: string;
  approved: string;
}
type Col = DataTableColumn<Row>;

// WHY: Shipping has no detail route yet, so the Open column's path is cast.
const OPEN_PATH = '/shipments/:id' as unknown as OpenRecordPath;

const col = (key: keyof Row & string, rest: Partial<Col> = {}): Col => ({ key, label: key, ...rest });

describe('colId', () => {
  test('colId_WithOrWithoutId_ShouldReturnIdElseKey', () => {
    expect(colId(col('vendor'))).toBe('vendor');
    expect(colId(col('vendor', { id: 'vendor-short' }))).toBe('vendor-short');
  });
});

test('headerClass_WithPlainColumn_ShouldReturnNoClassOnHeaderOrBody', () => {
  expect(cellClass(col('vendor'))).toBeUndefined();
  expect(headerClass(col('vendor'))).toBeUndefined();
});

test('headerClass_WithColumnClass_ShouldCarryItOnHeaderAndBody', () => {
  const c = col('vendor', { class: 'cell-break-anywhere' });
  expect(cellClass(c)).toBe('cell-break-anywhere');
  expect(headerClass(c)).toBe('cell-break-anywhere');
});

test('headerClass_WithBand_ShouldTintHeaderAndBodyAlike', () => {
  const c = col('account', { band: 'money' });
  expect(cellClass(c)).toBe('dt-band-money');
  expect(headerClass(c)).toBe('dt-band-money');
});

test('headerClass_WithMinWidth_ShouldCarryTierOnHeaderAndBody', () => {
  const c = col('company', { minWidth: '24ch' });
  expect(cellClass(c)).toBe('dt-min-w-24ch');
  expect(headerClass(c)).toBe('dt-min-w-24ch');
});

test('cellClass_WithIdentifierAndWrapHeader_ShouldKeepBodyAndHeaderClassesApart', () => {
  const c = col('account', { identifier: true, wrapHeader: true });
  expect(cellClass(c)).toBe('dt-identifier');
  expect(headerClass(c)).toBe('dt-head-wrap');
});

test('headerClass_WhenPinnedOrGroupStart_ShouldCarryPlaceOnHeaderAndBody', () => {
  const c = col('vendor', { band: 'money' });
  expect(cellClass(c, { pinned: true })).toBe('dt-band-money dt-fixed');
  expect(headerClass(c, { pinned: true })).toBe('dt-band-money dt-fixed');
  expect(cellClass(c, { groupStart: true })).toBe('dt-band-money dt-group-start');
  expect(headerClass(c, { groupStart: true })).toBe('dt-band-money dt-group-start');
});

test('cellClass_WithEveryFlag_ShouldListClassesInStableOrder', () => {
  const c = col('account', { class: 'x', band: 'money', minWidth: '10ch', identifier: true });
  expect(cellClass(c, { pinned: true, groupStart: true })).toBe(
    'x dt-band-money dt-min-w-10ch dt-fixed dt-group-start dt-identifier',
  );
});

describe('truncateLimit', () => {
  test('truncateLimit_WithOrWithoutTruncate_ShouldReturnColumnTruncate', () => {
    expect(truncateLimit(col('by', { truncate: 16 }))).toBe(16);
    expect(truncateLimit(col('by'))).toBeUndefined();
  });

  test('truncateLimit_WithIdentifierColumn_ShouldNeverShorten', () => {
    expect(truncateLimit(col('account', { identifier: true, truncate: 8 }))).toBeUndefined();
    expect(truncateLimit(col('account', { identifier: true }))).toBeUndefined();
  });
});

describe('badgeTokens', () => {
  test('badgeTokens_WithCommaListOrNull_ShouldSplitTrimAndDropEmpties', () => {
    expect(badgeTokens(' A, B ,,C ')).toEqual(['A', 'B', 'C']);
    expect(badgeTokens(null)).toEqual([]);
  });
});

describe('pinnedColumnId', () => {
  test('pinnedColumnId_WithFixedFirstColumn_ShouldPinIt', () => {
    expect(pinnedColumnId([col('vendor', { fixed: true }), col('company')])).toBe('vendor');
  });

  test('pinnedColumnId_WithColumnId_ShouldPinById', () => {
    expect(pinnedColumnId([col('vendor', { fixed: true, id: 'vendor-wide' })])).toBe('vendor-wide');
  });

  test('pinnedColumnId_WithUnfixedFirstColumn_ShouldPinNothing', () => {
    expect(pinnedColumnId([col('vendor'), col('company', { fixed: true })])).toBeNull();
  });

  test('pinnedColumnId_WhenFixedColumnIsHidden_ShouldPinNothing', () => {
    // WHY: DataTable passes only the visible columns: with "vendor" hidden, "company" is first and not fixed.
    expect(pinnedColumnId([col('company'), col('changed')])).toBeNull();
  });

  test('pinnedColumnId_WithNoColumns_ShouldPinNothing', () => {
    expect(pinnedColumnId([])).toBeNull();
  });
});

describe('groupSpans', () => {
  test('groupSpans_WithNoGroupedColumn_ShouldReturnNull', () => {
    expect(groupSpans([col('vendor'), col('company')], null)).toBeNull();
    expect(groupSpans([], null)).toBeNull();
  });

  test('groupSpans_WithNeighbouringColumns_ShouldShareOneCellPerGroupOrGap', () => {
    const spans = groupSpans(
      [
        col('vendor'),
        col('company'),
        col('changed', { group: 'Change' }),
        col('by', { group: 'Change' }),
        col('account', { group: 'Bank account' }),
        col('bank', { group: 'Bank account' }),
        col('approved'),
      ],
      null,
    );
    expect(spans).toEqual([
      { key: 'vendor', label: null, colspan: 2, pinned: false },
      { key: 'changed', label: 'Change', colspan: 2, pinned: false },
      { key: 'account', label: 'Bank account', colspan: 2, pinned: false },
      { key: 'approved', label: null, colspan: 1, pinned: false },
    ]);
  });

  test('groupSpans_WithPinnedColumn_ShouldGiveItOwnEmptyCellOutsideAnyGroup', () => {
    const cols = [
      col('vendor', { fixed: true, group: 'Change' }),
      col('company', { group: 'Change' }),
      col('changed', { group: 'Change' }),
    ];
    expect(groupSpans(cols, 'vendor')).toEqual([
      { key: 'vendor', label: null, colspan: 1, pinned: true },
      { key: 'company', label: 'Change', colspan: 2, pinned: false },
    ]);
  });

  test('groupSpans_WithSameGroupNameApart_ShouldReturnTwoCells', () => {
    const spans = groupSpans([col('changed', { group: 'A' }), col('by'), col('account', { group: 'A' })], null);
    expect(spans?.map((s) => [s.label, s.colspan])).toEqual([
      ['A', 1],
      [null, 1],
      ['A', 1],
    ]);
  });

  test('groupSpans_WhenColumnIsHidden_ShouldSpanOnlyVisibleColumns', () => {
    const all = [
      col('changed', { group: 'Change' }),
      col('by', { group: 'Change' }),
      col('account', { group: 'Bank account' }),
      col('bank', { group: 'Bank account' }),
    ];
    const withoutBy = all.filter((c) => c.key !== 'by');
    expect(groupSpans(withoutBy, null)?.map((s) => [s.label, s.colspan])).toEqual([
      ['Change', 1],
      ['Bank account', 2],
    ]);
  });

  test('groupSpans_WhenWholeGroupIsHidden_ShouldDropItsCellOrTheRow', () => {
    const grouped = [col('vendor'), col('changed', { group: 'Change' }), col('account', { group: 'Bank account' })];
    expect(groupSpans(grouped.filter((c) => c.key !== 'changed'), null)?.map((s) => s.label)).toEqual([
      null,
      'Bank account',
    ]);
    expect(groupSpans([grouped[0]], null)).toBeNull();
  });

  test('groupSpans_WithMixedColumns_ShouldAddUpToVisibleColumnCount', () => {
    const cols = [
      col('vendor', { fixed: true }),
      col('company', { group: 'X' }),
      col('changed', { group: 'X' }),
      col('by'),
      col('account', { group: 'Y' }),
    ];
    const spans = groupSpans(cols, 'vendor') ?? [];
    expect(spans.reduce((n, s) => n + s.colspan, 0)).toBe(cols.length);
  });
});

describe('groupStartIds', () => {
  test('groupStartIds_WithNoGroups_ShouldBeEmpty', () => {
    expect(groupStartIds([col('vendor'), col('company')], null).size).toBe(0);
  });

  test('groupStartIds_WithGroupsAndGaps_ShouldMarkEachStartButNeverTheFirstColumn', () => {
    const starts = groupStartIds(
      [
        col('vendor'),
        col('company'),
        col('changed', { group: 'Change' }),
        col('by', { group: 'Change' }),
        col('account', { group: 'Bank account' }),
        col('approved'),
      ],
      null,
    );
    expect([...starts]).toEqual(['changed', 'account', 'approved']);
  });

  test('groupStartIds_WithColumnAfterPinned_ShouldNotMarkIt', () => {
    const starts = groupStartIds(
      [col('vendor', { fixed: true }), col('company', { group: 'Change' }), col('changed', { group: 'Change' }), col('account', { group: 'Bank account' })],
      'vendor',
    );
    expect([...starts]).toEqual(['account']);
  });

  test('groupStartIds_WithColumnId_ShouldUseIdNotKey', () => {
    const starts = groupStartIds([col('vendor'), col('company', { group: 'G', id: 'company-g' })], null);
    expect([...starts]).toEqual(['company-g']);
  });
});

describe('tableLayout', () => {
  test('tableLayout_WithNoFixedColumnOrGroup_ShouldHaveNeither', () => {
    const layout = tableLayout([col('vendor'), col('company')]);
    expect(layout.pinnedId).toBeNull();
    expect(layout.groups).toBeNull();
    expect(layout.groupStarts.size).toBe(0);
    expect(layout.places.get('vendor')).toEqual({ pinned: false, groupStart: false });
  });

  test('tableLayout_WithFixedAndGroupedColumns_ShouldPlaceEveryVisibleColumn', () => {
    const layout = tableLayout([
      col('vendor', { fixed: true }),
      col('company'),
      col('changed', { group: 'Change' }),
      col('by', { group: 'Change' }),
      col('account', { group: 'Bank account' }),
    ]);
    expect(layout.pinnedId).toBe('vendor');
    expect(layout.places.get('vendor')).toEqual({ pinned: true, groupStart: false });
    expect(layout.places.get('company')).toEqual({ pinned: false, groupStart: false });
    expect(layout.places.get('changed')).toEqual({ pinned: false, groupStart: true });
    expect(layout.places.get('by')).toEqual({ pinned: false, groupStart: false });
    expect(layout.places.get('account')).toEqual({ pinned: false, groupStart: true });
    expect(layout.groups?.map((s) => [s.label, s.colspan, s.pinned])).toEqual([
      [null, 1, true],
      [null, 1, false],
      ['Change', 2, false],
      ['Bank account', 1, false],
    ]);
  });

  test('tableLayout_WithGroups_ShouldStartGroupRowCellsWhereColumnsStart', () => {
    const layout = tableLayout([
      col('vendor', { fixed: true }),
      col('company'),
      col('changed', { group: 'Change' }),
      col('account', { group: 'Bank account' }),
    ]);
    const spanStarts = (layout.groups ?? []).filter((s) => layout.groupStarts.has(s.key)).map((s) => s.key);
    expect(spanStarts).toEqual(['changed', 'account']);
  });
});

describe('groupHeadClass', () => {
  const span = (key: string, pinned = false) => ({ key, label: null, colspan: 1, pinned });

  test('groupHeadClass_WithPlainGapCell_ShouldReturnNoClass', () => {
    expect(groupHeadClass(span('company'), new Set())).toBeUndefined();
  });

  test('groupHeadClass_WithPinnedCell_ShouldReturnDtFixed', () => {
    expect(groupHeadClass(span('vendor', true), new Set())).toBe('dt-fixed');
  });

  test('groupHeadClass_WithGroupStartCell_ShouldReturnDtGroupStart', () => {
    expect(groupHeadClass(span('changed'), new Set(['changed']))).toBe('dt-group-start');
    expect(groupHeadClass(span('by'), new Set(['changed']))).toBeUndefined();
  });
});

const openCol = col('vendor', { open: OPEN_PATH, label: 'Open' });

test('tableLayout_WithOpenColumnBeforeFixedColumn_ShouldPinOpenWithFixedColumn', () => {
  const cols = [openCol, col('company', { fixed: true }), col('changed')];
  expect(pinnedColumnId(cols)).toBe('company');
  const layout = tableLayout(cols);
  expect(layout.places.get('vendor')).toEqual({ pinned: true, groupStart: false });
  expect(layout.places.get('company')).toEqual({ pinned: true, afterOpen: true, groupStart: false });
  expect(layout.places.get('changed')).toEqual({ pinned: false, groupStart: false });
});

test('tableLayout_WithOpenColumnAndNoFixedColumn_ShouldNotPinOpen', () => {
  const cols = [openCol, col('company'), col('changed')];
  expect(pinnedColumnId(cols)).toBeNull();
  expect(tableLayout(cols).places.get('vendor')).toEqual({ pinned: false, groupStart: false });
});

test('groupSpans_WithOpenColumnBeforeFixedColumn_ShouldGiveEachPinnedColumnOwnCornerCell', () => {
  const spans = groupSpans([openCol, col('company', { fixed: true }), col('changed', { group: 'Change' })], 'company');
  expect(spans?.map((s) => [s.key, s.pinned, s.afterOpen ?? false])).toEqual([
    ['vendor', true, false],
    ['company', true, true],
    ['changed', false, false],
  ]);
  expect(groupHeadClass(spans![1], new Set())).toBe('dt-fixed dt-fixed-after-open');
});

test('cellClass_WithPinnedOpenColumn_ShouldCarryNarrowOpenAndPinnedClasses', () => {
  expect(headerClass(openCol, { pinned: true })).toBe('dt-fixed dt-open');
  expect(cellClass(openCol, { pinned: true })).toBe('dt-fixed dt-open');
  expect(cellClass(col('company'), { pinned: true, afterOpen: true })).toBe('dt-fixed dt-fixed-after-open');
});

test('groupSpans_WithBandedColumns_ShouldCarryBandOnlyWhenWholeGroupShares', () => {
  const spans = groupSpans(
    [
      col('vendor', { fixed: true }),
      col('account', { group: 'Bank account', band: 'money' }),
      col('bank', { group: 'Bank account', band: 'money' }),
      col('changed', { group: 'Change' }),
      col('by', { group: 'Mixed', band: 'money' }),
      col('approved', { group: 'Mixed' }),
    ],
    'vendor',
  );
  expect(spans?.map((s) => [s.label, s.band])).toEqual([
    [null, undefined],
    ['Bank account', 'money'],
    ['Change', undefined],
    ['Mixed', undefined],
  ]);
  expect(groupHeadClass(spans![1], new Set())).toBe('dt-band-money');
});

describe('pinnedTitle', () => {
  test('pinnedTitle_WithPinnedName_ShouldCarryFullText', () => {
    expect(pinnedTitle(col('vendor'), { pinned: true }, 'A Very Long Vendor Name Co., Ltd.')).toBe('A Very Long Vendor Name Co., Ltd.');
    expect(pinnedTitle(col('vendor'), { pinned: true }, 42)).toBe('42');
  });

  test('pinnedTitle_WithUnpinnedIdentifierOpenOrEmptyValue_ShouldReturnUndefined', () => {
    expect(pinnedTitle(col('vendor'), { pinned: false }, 'x')).toBeUndefined();
    expect(pinnedTitle(col('vendor'), undefined, 'x')).toBeUndefined();
    expect(pinnedTitle(col('account', { identifier: true }), { pinned: true }, '123')).toBeUndefined();
    expect(pinnedTitle(col('vendor', { open: OPEN_PATH }), { pinned: true }, 5)).toBeUndefined();
    expect(pinnedTitle(col('vendor'), { pinned: true }, '')).toBeUndefined();
    expect(pinnedTitle(col('vendor'), { pinned: true }, null)).toBeUndefined();
  });
});
