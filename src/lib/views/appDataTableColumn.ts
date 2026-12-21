import { rmaUi } from '$lib/rmaUi';

/**
 * WHY: the column props of the cells only one app draws. Empty here; an app adds its own by
 * declaration merging (`declare module '@rmagroup/ui/views/appDataTableColumn.js'`) and draws them
 * through configureRmaUi `components.AppDataTableCell` and `components.hasAppCell`.
 */
// WHY: Row is unused here but must match the app's merged declaration, which reads it.
export interface AppDataTableColumn<Row extends object> {}

export const hasAppCell = <Row extends object>(col: AppDataTableColumn<Row>): boolean => rmaUi().components.hasAppCell?.(col) ?? false;

export const tableNamesShort = (): boolean => rmaUi().display.tableNamesShort;
