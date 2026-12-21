import type { SheetData } from 'write-excel-file/browser';
import { saveBlob } from './saveBlob';

export const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** WHY: raw values only, never display text: a Date stays a date and a number a number in Excel. */
export type XlsxCell = string | number | boolean | Date | null;

export interface XlsxColumn {
  header: string;
  /** WHY: an Excel number format such as `yyyy-mm-dd hh:mm`, so a date cell reads as the table shows it. */
  format?: string;
}

export interface XlsxSheet {
  columns: XlsxColumn[];
  rows: XlsxCell[][];
}

const WIDEST_COLUMN = 60;

function cellWidth(cell: XlsxCell, column: XlsxColumn): number {
  if (cell === null) return 0;
  if (cell instanceof Date) return (column.format ?? 'yyyy-mm-dd').length;
  return String(cell).length;
}

export function columnWidths(sheet: XlsxSheet): number[] {
  return sheet.columns.map((column, i) => {
    const widest = sheet.rows.reduce((w, row) => Math.max(w, cellWidth(row[i] ?? null, column)), column.header.length);
    return Math.min(widest + 2, WIDEST_COLUMN);
  });
}

export function sheetData(sheet: XlsxSheet): SheetData {
  const header = sheet.columns.map((c) => ({ value: c.header, fontWeight: 'bold' as const }));
  const body = sheet.rows.map((row) =>
    sheet.columns.map((column, i) => {
      const value = row[i] ?? null;
      if (value === null || value === '') return null;
      if (value instanceof Date) return { value, type: Date, format: column.format ?? 'yyyy-mm-dd' };
      if (typeof value === 'number') return { value, type: Number, format: column.format };
      if (typeof value === 'boolean') return { value, type: Boolean };
      return { value, type: String };
    }),
  );
  return [header, ...body];
}

export async function saveXlsx(sheet: XlsxSheet, fileName: string): Promise<void> {
  // WHY: imported on the first Download, so the spreadsheet writer stays out of the page bundle.
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const file = await writeXlsxFile(sheetData(sheet), {
    columns: columnWidths(sheet).map((width) => ({ width })),
    stickyRowsCount: 1,
  }).toBlob();
  saveBlob(new Blob([file], { type: XLSX_MIME_TYPE }), fileName);
}
