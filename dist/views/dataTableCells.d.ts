import type { DataTableColumn } from '../components/layout/DataTable.svelte';
import type { NarrowingConfig } from '../reactiveQueryHandlers/listNarrowing';
import type { XlsxCell, XlsxSheet } from '../util/xlsxFile';
export declare function cellText<T extends object>(col: DataTableColumn<T>, row: T): string;
export declare function cellValue<T extends object>(col: DataTableColumn<T>, row: T): XlsxCell;
export declare const downloadColumns: <T extends object>(visible: DataTableColumn<T>[]) => DataTableColumn<T>[];
export declare function tableSheet<T extends object>(visible: DataTableColumn<T>[], rows: readonly T[]): XlsxSheet;
export declare function tableFileName(name: string, now?: Date): string;
/** WHY: getters, read on every pass, so hiding a column stops the box matching it and a new
 *  `columns` prop brings its own dropdowns. */
export declare function tableNarrowingConfig<T extends object>(columns: () => DataTableColumn<T>[], visible: () => DataTableColumn<T>[]): NarrowingConfig<T>;
/** WHY: an identifier is never cut (a clipped code is a wrong one), and a mark, a badge or a name
 *  draws its own width. */
export declare const clipsCell: <T extends object>(col: DataTableColumn<T>) => boolean;
/** WHY: a record page's table drops a column nobody filled, so the filled ones get its width; a
 *  table with no rows keeps every header, and a required or Open column always stays. */
export declare function emptyColumnIds<T extends object>(columns: readonly DataTableColumn<T>[], rows: readonly T[], required: ReadonlySet<string>): Set<string>;
