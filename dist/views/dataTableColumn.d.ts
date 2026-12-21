import type { DataTableColumn } from '../components/layout/DataTable.svelte';
export type SortDir = 'asc' | 'desc';
export interface ColumnPlace {
    pinned?: boolean;
    afterOpen?: boolean;
    groupStart?: boolean;
}
/** WHY: two columns may share a `key` as long as at most one omits `id`. */
export declare const colId: <T extends object>(col: DataTableColumn<T>) => string;
/** WHY: when any column sets `required: true` that set is the whole rule; otherwise the first
 *  `requiredFirstColumns` non-Open columns (at least 1) are, so a table always keeps one. */
export declare const requiredColumnIds: <T extends object>(columns: DataTableColumn<T>[], requiredFirstColumns?: number) => Set<string>;
export declare const showsColumnToggle: <T extends object>(columns: DataTableColumn<T>[], required: ReadonlySet<string>) => boolean;
/** WHY: `known` lets a column added later take its own `defaultHidden`: a column the saved state
 *  has never seen was not chosen either way. `known` is null for the bare-array format. */
export interface SavedColumns {
    hidden: string[];
    known: string[] | null;
}
export declare const parseSavedColumns: (raw: string | null) => SavedColumns | null | "invalid";
export declare const restoreHiddenColumns: <T extends object>(columns: DataTableColumn<T>[], saved: readonly string[] | null, required: ReadonlySet<string>, known?: readonly string[] | null) => Set<string>;
/** WHY: the ids of another column set under the same `name` are kept. */
export declare const saveColumnChoice: <T extends object>(columns: DataTableColumn<T>[], required: ReadonlySet<string>, previous: SavedColumns | null, next: ReadonlySet<string>) => SavedColumns;
export declare const canToggleColumn: <T extends object>(required: ReadonlySet<string>, col: DataTableColumn<T>) => boolean;
/** WHY: in "Show all" the toggle applies to that view (nothing hidden), so the checkboxes and the
 *  table keep agreeing. */
export declare const toggleHiddenColumn: <T extends object>(required: ReadonlySet<string>, hidden: ReadonlySet<string>, col: DataTableColumn<T>, revealAll: boolean) => Set<string> | null;
/** WHY: on both th and td so the floor holds whichever cell the auto table layout measures. */
export declare const minWidthClass: <T extends object>(col: DataTableColumn<T>) => string;
export declare const cellClass: <T extends object>(col: DataTableColumn<T>, place?: ColumnPlace) => string | undefined;
export declare const headerClass: <T extends object>(col: DataTableColumn<T>, place?: ColumnPlace) => string | undefined;
/** WHY: always set on a pinned name cell, which elements.css clips; whether it is clipped would take
 *  a DOM measurement. */
export declare const pinnedTitle: <T extends object>(col: DataTableColumn<T>, place: ColumnPlace | undefined, value: unknown) => string | undefined;
/** WHY: an identifier is never shortened: a clipped account number or code is a wrong one. */
export declare const truncateLimit: <T extends object>(col: DataTableColumn<T>) => number | undefined;
export declare const badgeTokens: (value: unknown) => string[];
/** WHY: only the first visible column (after a leading Open column) can be pinned, so a fixed
 *  column the person hides leaves the next one scrolling like the rest. */
export declare const pinnedColumnId: <T extends object>(visible: DataTableColumn<T>[]) => string | null;
export declare const pinnedOpenId: <T extends object>(visible: DataTableColumn<T>[]) => string | null;
export interface GroupSpan {
    key: string;
    label: string | null;
    colspan: number;
    pinned: boolean;
    afterOpen?: boolean;
    band?: 'money';
}
/** WHY: the pinned column is always its own empty cell, so a group never spans a sticky cell and a
 *  scrolling one. A group is only neighbouring columns: the same name twice, apart, is two cells. */
export declare function groupSpans<T extends object>(visible: DataTableColumn<T>[], pinnedId: string | null): GroupSpan[] | null;
export declare const groupHeadClass: (span: GroupSpan, groupStarts: ReadonlySet<string>) => string | undefined;
/** WHY: the first column has nothing to its left and the column after the pinned one already has
 *  the pinned edge, so neither gets a group rule. */
export declare function groupStartIds<T extends object>(visible: DataTableColumn<T>[], pinnedId: string | null): Set<string>;
export interface TableLayout {
    pinnedId: string | null;
    groups: GroupSpan[] | null;
    places: ReadonlyMap<string, ColumnPlace>;
    groupStarts: ReadonlySet<string>;
}
export declare function tableLayout<T extends object>(visible: DataTableColumn<T>[]): TableLayout;
