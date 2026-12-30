import { activeStatusDisplay } from '../util/activeStatusDisplay';
import { formatServerDate } from '../util/formatDate';
import { colId } from './dataTableColumn';
import { hasAppCell } from './appDataTableColumn';
const statusWord = (col, value) => col.statusDisplay ? col.statusDisplay(value).label : String(value ?? '');
const peopleNames = (col, row) => (col.people?.(row) ?? []).map((p) => (p.suffix ? `${p.name} (${p.suffix})` : p.name)).join(', ');
export function cellText(col, row) {
    if (col.open)
        return '';
    const value = row[col.key];
    if (col.people)
        return peopleNames(col, row);
    if (col.links)
        return col.links(row).map((l) => l.text).join(', ');
    if (col.status)
        return statusWord(col, value);
    if (col.booleanStatus)
        return activeStatusDisplay(value).label;
    if (col.format)
        return formatServerDate(value, col.format);
    const text = value == null ? '' : String(value);
    const suffix = col.suffix?.(row);
    return suffix ? `${text} ${suffix}` : text;
}
const EXCEL_DATE_FORMATS = {
    'yyyy-mm': 'yyyy-mm',
    'yyyy-mm-dd': 'yyyy-mm-dd',
    'yyyy-mm-dd hh:mm': 'yyyy-mm-dd hh:mm',
    'yyyy-mm-dd hh:mm:ss': 'yyyy-mm-dd hh:mm:ss',
    compact: 'yyyy-mm-dd hh:mm',
    'hh:mm': 'yyyy-mm-dd hh:mm',
};
/** CONTRACT(Browser): the spreadsheet writer reads a Date's UTC fields and Excel has no time zone, so
 *  the local wall-clock time the screen shows is moved into the UTC fields. */
function exportDate(value) {
    if (typeof value !== 'string' || value === '')
        return null;
    const d = new Date(value);
    if (isNaN(d.getTime()))
        return null;
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()));
}
export function cellValue(col, row) {
    if (col.download)
        return col.download(row);
    const value = row[col.key];
    if (col.format)
        return exportDate(value);
    if (typeof value === 'number' && !col.status)
        return value;
    const text = cellText(col, row);
    return text === '' ? null : text;
}
export const downloadColumns = (visible) => visible.filter((c) => !c.open);
export function tableSheet(visible, rows) {
    const columns = downloadColumns(visible);
    return {
        columns: columns.map((c) => ({ header: c.exportLabel ?? c.label, format: c.format ? EXCEL_DATE_FORMATS[c.format] : undefined })),
        rows: rows.map((row) => columns.map((c) => cellValue(c, row))),
    };
}
export function tableFileName(name, now = new Date()) {
    return `${name} ${formatServerDate(now.toISOString(), 'yyyy-mm-dd')}.xlsx`;
}
function choiceNoun(col) {
    if (typeof col.choices === 'object')
        return col.choices;
    const one = col.label.toLowerCase();
    return { one, many: `${one}s` };
}
function choiceFacet(col) {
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
export function tableNarrowingConfig(columns, visible) {
    return {
        searchText: (row) => visible().map((c) => cellText(c, row)).join('\n'),
        get facets() {
            return columns().filter((c) => c.choices).map(choiceFacet);
        },
    };
}
/** WHY: an identifier is never cut (a clipped code is a wrong one), and a mark, a badge or a name
 *  draws its own width. */
export const clipsCell = (col) => !(col.open || col.identifier || col.status || col.booleanStatus || col.badges || col.people || col.person || col.copyable || hasAppCell(col));
const showsNothing = (col, row) => !col.peopleEmpty && cellText(col, row).trim() === '';
/** WHY: a record page's table drops a column nobody filled, so the filled ones get its width; a
 *  table with no rows keeps every header, and a required or Open column always stays. */
export function emptyColumnIds(columns, rows, required) {
    if (rows.length === 0)
        return new Set();
    return new Set(columns
        .filter((col) => !col.open && !required.has(colId(col)) && rows.every((row) => showsNothing(col, row)))
        .map(colId));
}
