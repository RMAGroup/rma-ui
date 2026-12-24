import type { DataTableColumn } from '$lib/components/layout/DataTable.svelte';
import type { FacetView, TickCount } from '$lib/reactiveQueryHandlers/listNarrowing';
import type { ListCount } from '$lib/reactiveQueryHandlers/listCount';

export interface DayRangeView {
  label: string;
  ahead: boolean;
  from: string;
  to: string;
  /** WHY: the first day after the last sends nothing, and the bar says so. */
  reversed: boolean;
}

/** WHY: the control beside the filter type: a list to choose from, a box to type in, or none. */
export type SubmitFilterChoice =
  | { control: 'list'; label: string; items: { value: string; label: string }[]; loading?: boolean }
  | { control: 'text'; label: string; placeholder: string };

// WHY: a list too big to filter as the person types: nothing left of Submit acts before Submit. The
// box after it is the view's own `text`, over the rows already there. SubmitFilterBar draws it.
export interface SubmitFilterView {
  readonly types: { value: string; label: string }[];
  readonly type: string;
  readonly choice: SubmitFilterChoice | null;
  readonly value: string;
  readonly days: { from: string; to: string } | null;
  /** WHY: takes the place of the count and turns Submit off; empty when the filter can be sent. */
  readonly problem: string;
  setType: (type: string) => void;
  setValue: (value: string) => void;
  setDays: (from: string, to: string) => void;
  submit: () => void;
}

// WHY: what FilterBar draws, so a table filtered in the browser (DataTableFilter) and one
// filtered on the server (ServerList) look and behave the same.
export interface TableFilterView {
  text: string;
  /** WHY: null while the list loads or could not be read, so an unread list never says 0. */
  readonly count: ListCount | null;
  /** WHY: Reset shows only then; a list has a count at rest but nothing to reset. */
  readonly isNarrowed: boolean;
  readonly countReserve: ListCount | null;
  /** WHY: a page of figures has no rows to count, so its bar says "Loading…" there; its room is kept. */
  readonly countNote?: { text: string; showing: boolean };
  readonly facetViews: FacetView[];
  readonly canDownload: boolean;
  /** WHY: false on a list whose file would mislead (raw codes nobody reads), so the bar draws no Download. */
  readonly offersDownload?: boolean;
  readonly downloadTitle: string;
  readonly downloadError: string;
  readonly emptyMessage: string | undefined;
  setFacet: (key: string, value: string | null) => void;
  /** WHY: only a list with a date column has a range; a table filtered in the browser has none. */
  readonly days?: DayRangeView | null;
  setDays?: (from: string, to: string) => void;
  /** WHY: a flag that overlaps the other choices (Mine) is ticked, with its count, beside the dropdowns. */
  readonly ticks?: TickCount[];
  setTick?: (key: string, on: boolean) => void;
  clear: () => void;
  /** WHY: a list that sets this gets SubmitFilterBar instead of FilterBar, and offers no dropdowns or ticks. */
  readonly submitFilter?: SubmitFilterView;
}

// WHY: a list whose handler owns its rows, its sort and its Download (a ServerList, or rows the
// browser holds under a page's own narrowing); DataTable draws `rows` as they come.
export interface TableSource<Row extends object> extends TableFilterView {
  readonly rows: readonly Row[];
  readonly ready: boolean;
  readonly loading: boolean;
  /** WHY: DataTable hands over its remembered sort before the first load, so that load already uses it. */
  useSort: (column: string | null, descending: boolean) => void;
  /** WHY: a list whose box filters the rows it holds matches the words in the columns showing, so a hidden column never matches. */
  useColumns?: (visible: () => DataTableColumn<Row>[]) => void;
  sortBy: (column: string | null, descending: boolean) => void;
  downloadAll: (visible: DataTableColumn<Row>[], name: string) => Promise<void> | void;
}
