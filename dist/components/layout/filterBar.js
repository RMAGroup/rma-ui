/** WHY: boxes on one line overlap from top to bottom, whatever their heights; a box wholly below
 *  another sits on a later line. Hidden boxes have no height and count for nothing. */
export function wrapsOntoTwoLines(boxes) {
    const drawn = boxes.filter((b) => b.bottom > b.top);
    if (drawn.length < 2)
        return false;
    return Math.max(...drawn.map((b) => b.top)) >= Math.min(...drawn.map((b) => b.bottom)) - 1;
}
/** WHY: the most choices that have not been seen wrapping at this width or wider; the rest fold. */
export function choicesOnBar(seen, key, total, barWidth) {
    if (seen.key !== key || barWidth === 0)
        return total;
    for (let shown = total; shown > 0; shown--)
        if ((seen.at[shown] ?? 0) < barWidth)
            return shown;
    return 0;
}
export function withWrap(seen, key, shown, barWidth) {
    const at = seen.key === key ? [...seen.at] : [];
    at[shown] = Math.max(at[shown] ?? 0, barWidth);
    return { key, at };
}
export function offeredFacets(facets) {
    return facets.filter((facet) => facet.offered);
}
/** WHY: the folded button says how many choices are set (a day range is one), so a narrowed list is never a surprise. */
export function foldLabel(facets, days = null, ticks = []) {
    const dated = days !== null && (days.from !== '' || days.to !== '') ? 1 : 0;
    const chosen = facets.filter((facet) => facet.value !== null).length + ticks.filter((tick) => tick.checked).length + dated;
    return chosen > 0 ? `Filters · ${chosen}` : 'Filters';
}
