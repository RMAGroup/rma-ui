// INVARIANT(dataTableCells.test.ts): the box matches the words a person reads in a cell, and the
// file carries the raw value behind them (a Date, a number), so Excel can sort and sum what the
// screen shows. A status is the one exception both ways: its display word, never the stored name.
import type { DataTableColumn } from '$lib/components/layout/DataTable.svelte';
import type { FacetDef, NarrowingConfig } from '$lib/reactiveQueryHandlers/listNarrowing';
import type { DateFormat } from '$lib/util/formatDate';
import type { XlsxCell, XlsxSheet } from '$lib/util/xlsxFile';
import { activeStatusDisplay } from '$lib/util/activeStatusDisplay';
import { formatServerDate } from '$lib/util/formatDate';
import { colId } from './dataTableColumn';
import { hasAppCell } from './appDataTableColumn';

const statusWord = <T extends object>(col: DataTableColumn<T>, value: unknown): string =>
  col.statusDisplay ? col.statusDisplay(value).label : String(value ?? '');

const peopleNames = <T extends object>(col: DataTableColumn<T>, row: T): string =>
  (col.people?.(row) ?? []).map((p) => (p.suffix ? `${p.name} (${p.suffix})` : p.name)).join(', ');

export function cellText<T extends object>(col: DataTableColumn<T>, row: T): string {
  if (col.open) return '';
  const value = row[col.key];
  if (col.people) return peopleNames(col, row);
  if (col.links) return col.links(row).map((l) => l.text).join(', ');
  if (col.status) return statusWord(col, value);
  if (col.booleanStatus) return activeStatusDisplay(value as boolean | null | undefined).label;
  if (col.format) return formatServerDate(value as string | null, col.format);
  const text = value == null ? '' : String(value);
  const suffix = col.suffix?.(row);
  return suffix ? `${text} ${suffix}` : text;
}

const EXCEL_DATE_FORMATS: Record<DateFormat, string> = {
  'yyyy-mm': 'yyyy-mm',
  'yyyy-mm-dd': 'yyyy-mm-dd',
  'yyyy-mm-dd hh:mm': 'yyyy-mm-dd hh:mm',
  'yyyy-mm-dd hh:mm:ss': 'yyyy-mm-dd hh:mm:ss',
  compact: 'yyyy-mm-dd hh:mm',
  'hh:mm': 'yyyy-mm-dd hh:mm',
};

/** CONTRACT(Browser): the spreadsheet writer reads a Date's UTC fields and Excel has no time zone, so
 *  the local wall-clock time the screen shows is moved into the UTC fields. */
function exportDate(value: unknown): Date | null {
  if (typeof value !== 'string' || value === '') return null;
  const d = new Date(value);
  if (isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()));
}

export function cellValue<T extends object>(col: DataTableColumn<T>, row: T): XlsxCell {
  if (col.download) return col.download(row);
  const value = row[col.key];
  if (col.format) return exportDate(value);
  if (typeof value === 'number' && !col.status) return value;
  const text = cellText(col, row);
  return text === '' ? null : text;
}

export const downloadColumns = <T extends object>(visible: DataTableColumn<T>[]): DataTableColumn<T>[] =>
  visible.filter((c) => !c.open);

export function tableSheet<T extends object>(visible: DataTableColumn<T>[], rows: readonly T[]): XlsxSheet {
  const columns = downloadColumns(visible);
  return {
    columns: columns.map((c) => ({ header: c.exportLabel ?? c.label, format: c.format ? EXCEL_DATE_FORMATS[c.format] : undefined })),
    rows: rows.map((row) => columns.map((c) => cellValue(c, row))),
  };
}

export function tableFileName(name: string, now: Date = new Date()): string {
  return `${name} ${formatServerDate(now.toISOString(), 'yyyy-mm-dd')}.xlsx`;
}

function choiceNoun<T extends object>(col: DataTableColumn<T>): { one: string; many: string } {
  if (typeof col.choices === 'object') return col.choices;
  const one = col.label.toLowerCase();
  return { one, many: `${one}s` };
}

function choiceFacet<T extends object>(col: DataTableColumn<T>): FacetDef<T> {
  const noun = choiceNoun(col);
  return {
    key: colId(col),
    singular: noun.one,
    plural: noun.many,
    optionsOf: (row) => {
      const text = cellText(col, row);
      return text === '' ? [] : [{ value: text, label: text }];
    },
  };
}

/** WHY: getters, read on every pass, so hiding a column stops the box matching it and a new
 *  `columns` prop brings its own dropdowns. */
export function tableNarrowingConfig<T extends object>(
  columns: () => DataTableColumn<T>[],
  visible: () => DataTableColumn<T>[],
): NarrowingConfig<T> {
  return {
    searchText: (row) => visible().map((c) => cellText(c, row)).join('\n'),
    get facets() {
      return columns().filter((c) => c.choices).map(choiceFacet);
    },
  };
}

/** WHY: an identifier is never cut (a clipped code is a wrong one), and a mark, a badge or a name
 *  draws its own width. */
export const clipsCell = <T extends object>(col: DataTableColumn<T>): boolean =>
  !(col.open || col.identifier || col.status || col.booleanStatus || col.badges || col.people || col.person || col.copyable || hasAppCell(col));

const showsNothing = <T extends object>(col: DataTableColumn<T>, row: T): boolean =>
  !col.peopleEmpty && cellText(col, row).trim() === '';

/** WHY: a record page's table drops a column nobody filled, so the filled ones get its width; a
 *  table with no rows keeps every header, and a required or Open column always stays. */
export function emptyColumnIds<T extends object>(
  columns: readonly DataTableColumn<T>[],
  rows: readonly T[],
  required: ReadonlySet<string>,
): Set<string> {
  if (rows.length === 0) return new Set();
  return new Set(
    columns
      .filter((col) => !col.open && !required.has(colId(col)) && rows.every((row) => showsNothing(col, row)))
      .map(colId),
  );
}
