import { rmaUi } from '../rmaUi';
export const hasAppCell = (col) => rmaUi().components.hasAppCell?.(col) ?? false;
export const tableNamesShort = () => rmaUi().display.tableNamesShort;
