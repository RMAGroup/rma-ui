/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import type { DataTableColumn } from '$lib/components/layout/DataTable.svelte';
import { analyze } from '$lib/reactiveQueryHandlers/listNarrowing';
import { cellText, cellValue, clipsCell, emptyColumnIds, tableFileName, tableNarrowingConfig, tableSheet } from './dataTableCells';

interface Row {
  id: number;
  code: string;
  office: string | null;
  status: string;
  created: string;
  pieces: number;
}

const statusDisplay = (v: unknown) => ({ label: v === 'IN_TRANSIT' ? 'In transit' : 'Planned', mark: null });

const columns: DataTableColumn<Row>[] = [
  { key: 'id', label: 'Open', open: '/shipments/:id' as never },
  { key: 'code', label: 'Shipment', identifier: true },
  { key: 'office', label: 'Office', choices: true },
  { key: 'status', label: 'Status', status: true, statusDisplay, choices: { one: 'status', many: 'statuses' } },
  { key: 'created', label: 'Created', format: 'yyyy-mm-dd hh:mm' },
  { key: 'pieces', label: 'Pieces', numeric: true },
];
const [open, code, office, status, created, pieces] = columns;

const rows: Row[] = [
  { id: 1, code: '2026-5001-TH', office: 'Bangkok', status: 'IN_TRANSIT', created: '2026-12-01T03:00:00Z', pieces: 1200 },
  { id: 2, code: '2026-5002-TH', office: 'Laem Chabang', status: 'PLANNED', created: '2026-12-02T03:00:00Z', pieces: 4 },
  { id: 3, code: '2026-5003-TH', office: null, status: 'IN_TRANSIT', created: '2026-12-03T03:00:00Z', pieces: 9 },
];

const none = { text: '', stage: null, ticks: {}, facets: {} };

describe('cellText', () => {
  test('cellText_WithStatusColumn_ShouldReadTheDisplayWordNotTheStoredName', () => {
    expect(cellText(status, rows[0])).toBe('In transit');
  });

  test('cellText_WithLinksColumn_ShouldReadEveryLinksText', () => {
    const legs: DataTableColumn<Row> = { key: 'code', label: 'Legs', links: () => [{ text: 'Leg 1', href: '#a' }, { text: 'Leg 2', href: '#b' }] };
    expect(cellText(legs, rows[0])).toBe('Leg 1, Leg 2');
  });

  test('cellText_WithOpenColumn_ShouldBeEmpty', () => {
    expect(cellText(open, rows[0])).toBe('');
  });

  test('cellText_WithEmptyValue_ShouldBeEmptyNotNull', () => {
    expect(cellText(office, rows[2])).toBe('');
  });
});

describe('cellValue', () => {
  test('cellValue_WithDateColumn_ShouldCarryTheLocalTimeTheScreenShows', () => {
    const value = cellValue(created, rows[0]) as Date;
    expect(value).toBeInstanceOf(Date);
    const shown = cellText(created, rows[0]);
    expect(value.toISOString().slice(0, 16).replace('T', ' ')).toBe(shown);
  });

  test('cellValue_WithNumber_ShouldStayANumberWithoutSeparators', () => {
    expect(cellValue(pieces, rows[0])).toBe(1200);
  });

  test('cellValue_WithStatus_ShouldBeTheDisplayWord', () => {
    expect(cellValue(status, rows[1])).toBe('Planned');
  });

  test('cellValue_WithDownloadOverride_ShouldUseIt', () => {
    expect(cellValue({ ...code, download: (r) => r.pieces * 2 }, rows[1])).toBe(8);
  });
});

describe('tableSheet', () => {
  test('tableSheet_WithOpenColumn_ShouldLeaveItOutAndKeepTheRestInOrder', () => {
    const sheet = tableSheet(columns, rows.slice(0, 1));
    expect(sheet.columns.map((c) => c.header)).toEqual(['Shipment', 'Office', 'Status', 'Created', 'Pieces']);
    expect(sheet.columns[3].format).toBe('yyyy-mm-dd hh:mm');
    expect(sheet.rows[0].slice(0, 3)).toEqual(['2026-5001-TH', 'Bangkok', 'In transit']);
  });

  test('tableSheet_WithExportLabel_ShouldHeadTheColumnWithItAndOthersWithTheirLabel', () => {
    const short: DataTableColumn<Row> = { key: 'office', label: 'Off', exportLabel: 'Office' };
    expect(tableSheet([code, short], rows).columns.map((c) => c.header)).toEqual(['Shipment', 'Office']);
  });

  test('tableSheet_WithHiddenColumn_ShouldDownloadOnlyTheColumnsShown', () => {
    expect(tableSheet([code, pieces], rows).columns.map((c) => c.header)).toEqual(['Shipment', 'Pieces']);
  });
});

describe('tableNarrowingConfig', () => {
  test('tableNarrowingConfig_WithTypedStatusWord_ShouldMatchWhatThePersonReads', () => {
    const config = tableNarrowingConfig(() => columns, () => columns);
    const ids = analyze(rows, config, { ...none, text: 'in trans' }).matching.map((r) => r.id);
    expect(ids).toEqual([1, 3]);
  });

  test('tableNarrowingConfig_WithHiddenColumn_ShouldNotMatchItsText', () => {
    const config = tableNarrowingConfig(() => columns, () => [code, status]);
    expect(analyze(rows, config, { ...none, text: 'bangkok' }).matching).toHaveLength(0);
  });

  test('tableNarrowingConfig_WithChoicesColumn_ShouldOfferOnlyValuesPresentWithCounts', () => {
    const config = tableNarrowingConfig(() => columns, () => columns);
    const facets = analyze(rows, config, none).facets;
    expect(facets.map((f) => f.key)).toEqual(['office', 'status']);
    expect(facets[1].placeholder).toBe('All 2 statuses');
    expect(facets[1].items.map((i) => i.label)).toEqual(['In transit (2)', 'Planned (1)']);
  });

  test('tableNarrowingConfig_WithChosenOffice_ShouldKeepOnlyItsRows', () => {
    const config = tableNarrowingConfig(() => columns, () => columns);
    const ids = analyze(rows, config, { ...none, facets: { office: 'Bangkok' } }).matching.map((r) => r.id);
    expect(ids).toEqual([1]);
  });
});

describe('clipsCell', () => {
  test('clipsCell_WithIdentifierOrStatus_ShouldNeverCutIt', () => {
    expect(clipsCell(code)).toBe(false);
    expect(clipsCell(status)).toBe(false);
    expect(clipsCell(office)).toBe(true);
  });
});

describe('tableFileName', () => {
  test('tableFileName_WithTableName_ShouldEndWithTodayAndXlsx', () => {
    expect(tableFileName('recent-shipments', new Date(2026, 11, 6, 9))).toBe('recent-shipments 2026-12-06.xlsx');
  });
});

describe('emptyColumnIds', () => {
  const required = new Set(['code']);

  test('emptyColumnIds_WithColumnBlankOnEveryRow_ShouldListIt', () => {
    const blank = rows.map((r) => ({ ...r, office: '  ' }));
    expect([...emptyColumnIds(columns, blank, required)]).toEqual(['office']);
  });

  test('emptyColumnIds_WithOneRowFilled_ShouldKeepTheColumn', () => {
    expect(emptyColumnIds(columns, rows, required).has('office')).toBe(false);
  });

  test('emptyColumnIds_WithRequiredColumnBlank_ShouldKeepIt', () => {
    const blank = rows.map((r) => ({ ...r, code: '' }));
    expect(emptyColumnIds(columns, blank, required).has('code')).toBe(false);
  });

  test('emptyColumnIds_WithNoRows_ShouldListNothing', () => {
    expect(emptyColumnIds(columns, [], required).size).toBe(0);
  });

  test('emptyColumnIds_WithZeroAmount_ShouldKeepTheColumn', () => {
    const zero = rows.map((r) => ({ ...r, pieces: 0 }));
    expect(emptyColumnIds(columns, zero, required).has('pieces')).toBe(false);
  });
});
