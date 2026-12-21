import type { SheetData } from 'write-excel-file/browser';
export declare const XLSX_MIME_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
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
export declare function columnWidths(sheet: XlsxSheet): number[];
export declare function sheetData(sheet: XlsxSheet): SheetData;
export declare function saveXlsx(sheet: XlsxSheet, fileName: string): Promise<void>;
