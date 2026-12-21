/**
 * WHY: the column props of the cells only one app draws. Empty here; an app adds its own by
 * declaration merging (`declare module '@rmagroup/ui/views/appDataTableColumn.js'`) and draws them
 * through configureRmaUi `components.AppDataTableCell` and `components.hasAppCell`.
 */
export interface AppDataTableColumn<Row extends object> {
}
export declare const hasAppCell: <Row extends object>(col: AppDataTableColumn<Row>) => boolean;
export declare const tableNamesShort: () => boolean;
