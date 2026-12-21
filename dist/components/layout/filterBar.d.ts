import type { FacetView, TickCount } from '../../reactiveQueryHandlers/listNarrowing';
import type { DayRangeView } from '../../views/tableFilterView';
export interface LineBox {
    top: number;
    bottom: number;
}
/** WHY: boxes on one line overlap from top to bottom, whatever their heights; a box wholly below
 *  another sits on a later line. Hidden boxes have no height and count for nothing. */
export declare function wrapsOntoTwoLines(boxes: readonly LineBox[]): boolean;
/** WHY: for each number of choices left on the bar, the widest bar seen wrapping with that many;
 *  kept for one bar as it is (its choices, title and message), so a changed bar is measured afresh. */
export interface WrapWidths {
    key: string;
    at: number[];
}
/** WHY: the most choices that have not been seen wrapping at this width or wider; the rest fold. */
export declare function choicesOnBar(seen: WrapWidths, key: string, total: number, barWidth: number): number;
export declare function withWrap(seen: WrapWidths, key: string, shown: number, barWidth: number): WrapWidths;
export declare function offeredFacets(facets: readonly FacetView[]): FacetView[];
/** WHY: the folded button says how many choices are set (a day range is one), so a narrowed list is never a surprise. */
export declare function foldLabel(facets: readonly FacetView[], days?: DayRangeView | null, ticks?: readonly TickCount[]): string;
