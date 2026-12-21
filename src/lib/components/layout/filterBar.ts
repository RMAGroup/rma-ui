import type { FacetView, TickCount } from '$lib/reactiveQueryHandlers/listNarrowing';
import type { DayRangeView } from '$lib/views/tableFilterView';

export interface LineBox {
  top: number;
  bottom: number;
}

/** WHY: boxes on one line overlap from top to bottom, whatever their heights; a box wholly below
 *  another sits on a later line. Hidden boxes have no height and count for nothing. */
export function wrapsOntoTwoLines(boxes: readonly LineBox[]): boolean {
  const drawn = boxes.filter((b) => b.bottom > b.top);
  if (drawn.length < 2) return false;
  return Math.max(...drawn.map((b) => b.top)) >= Math.min(...drawn.map((b) => b.bottom)) - 1;
}

/** WHY: for each number of choices left on the bar, the widest bar seen wrapping with that many;
 *  kept for one bar as it is (its choices, title and message), so a changed bar is measured afresh. */
export interface WrapWidths {
  key: string;
  at: number[];
}

/** WHY: the most choices that have not been seen wrapping at this width or wider; the rest fold. */
export function choicesOnBar(seen: WrapWidths, key: string, total: number, barWidth: number): number {
  if (seen.key !== key || barWidth === 0) return total;
  for (let shown = total; shown > 0; shown--) if ((seen.at[shown] ?? 0) < barWidth) return shown;
  return 0;
}

export function withWrap(seen: WrapWidths, key: string, shown: number, barWidth: number): WrapWidths {
  const at = seen.key === key ? [...seen.at] : [];
  at[shown] = Math.max(at[shown] ?? 0, barWidth);
  return { key, at };
}

export function offeredFacets(facets: readonly FacetView[]): FacetView[] {
  return facets.filter((facet) => facet.offered);
}

/** WHY: the folded button says how many choices are set (a day range is one), so a narrowed list is never a surprise. */
export function foldLabel(facets: readonly FacetView[], days: DayRangeView | null = null, ticks: readonly TickCount[] = []): string {
  const dated = days !== null && (days.from !== '' || days.to !== '') ? 1 : 0;
  const chosen = facets.filter((facet) => facet.value !== null).length + ticks.filter((tick) => tick.checked).length + dated;
  return chosen > 0 ? `Filters · ${chosen}` : 'Filters';
}
