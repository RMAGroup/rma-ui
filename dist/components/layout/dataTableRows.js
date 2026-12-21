// INVARIANT(dataTableRows.test.ts): sort FIRST, cut SECOND, so a list that draws only the newest N
// still lets a sort reach rows the cut would otherwise have dropped.
export function compareValues(a, b) {
    if (a == null && b == null)
        return 0;
    if (a == null)
        return -1;
    if (b == null)
        return 1;
    if (typeof a === 'number' && typeof b === 'number')
        return a - b;
    return String(a).localeCompare(String(b), undefined, {
        numeric: true,
        sensitivity: 'base',
    });
}
export function sortRows(rows, key, direction) {
    if (!key)
        return rows;
    const dir = direction === 'asc' ? 1 : -1;
    return [...rows].sort((x, y) => dir * compareValues(x[key], y[key]));
}
/** WHY: a wrong limit never hides rows. */
export function limitRows(sorted, max) {
    if (max === undefined || !Number.isInteger(max) || max < 1)
        return sorted;
    return sorted.length > max ? sorted.slice(0, max) : sorted;
}
export function visibleRows(rows, key, direction, max) {
    return limitRows(sortRows(rows, key, direction), max);
}
