import type { DateFormat } from '../../util/formatDate';
import type { StatusDisplay } from '../../util/statusMarks';
import type { ToneVariant } from '../../util/tone';
import type { OpenRecordPath } from '../shared/OpenRecordLink.svelte';
import type { XlsxCell } from '../../util/xlsxFile';
import type { AppDataTableColumn } from '../../views/appDataTableColumn';
export interface DataTableColumn<Row extends object> extends AppDataTableColumn<Row> {
    key: keyof Row & string;
    label: string;
    /** WHY: the Download heading where `label` is shortened to keep the column narrow. */
    exportLabel?: string;
    format?: DateFormat;
    /** WHY: not routed through Link.svelte, so this route-agnostic table stays free of `AppPath`;
     *  `p(...)` at the column definition checks the route. Null renders plain text. */
    link?: (row: Row) => string | null | undefined;
    /** WHY: every column that shows a person's name uses this instead of `link`, so every name
     *  opens the person slideout. Checked before `link`; null renders plain text. */
    person?: (row: Row) => number | null | undefined;
    people?: (row: Row) => Array<{
        id: number | null | undefined;
        name: string;
        suffix?: string;
        suffixVariant?: ToneVariant;
    }>;
    peopleEmpty?: {
        text: string;
        variant?: ToneVariant;
    };
    justify?: 'left' | 'center' | 'right';
    badges?: boolean;
    status?: boolean;
    statusDisplay?: (value: unknown) => StatusDisplay;
    sortable?: boolean;
    class?: string;
    wrapHeader?: boolean;
    headerTitle?: string;
    truncate?: number;
    /** WHY: separators belong on counts and amounts only, never on ids, years or page numbers. */
    numeric?: boolean;
    /** WHY: an amount shows a fixed number of decimals (money: 2) and still sorts as a number. */
    decimals?: number;
    /** WHY: a cell that names several records (a job's legs) links each one; null or none is blank. */
    links?: (row: Row) => ReadonlyArray<{
        text: string;
        href: string;
    }>;
    booleanStatus?: boolean;
    minWidth?: '10ch' | '14ch' | '18ch' | '24ch';
    copyable?: boolean;
    /** WHY: a column of a few repeated values (office, status) gets a dropdown of the values present,
     *  with counts; the object names them when the label plus "s" would read wrong. */
    choices?: boolean | {
        one: string;
        many: string;
    };
    /** WHY: for a cell whose raw value is not its key's (a computed amount); a status or a date needs none. */
    download?: (row: Row) => XlsxCell;
    /** WHY: the row carries the formatted suffix text; compute it in the handler, not here. */
    suffix?: (row: Row) => string | null | undefined;
    /** WHY: when no column sets `required`, the first `requiredFirstColumns` non-Open columns are
     *  required; when any column sets it, the explicit set is the whole rule. The Open column is
     *  never required, and the gear shows only when some non-Open column is optional. */
    required?: boolean;
    defaultHidden?: boolean;
    /** WHY: set only when two columns share a `key` yet must toggle independently. */
    id?: string;
    /** WHY: wins over every other flag and over the table's `cell` snippet, so a table with a
     *  custom cell still draws its Open link. */
    open?: OpenRecordPath;
    /** WHY: only the first visible column can be fixed. Set it on the identity column of a page
     *  table that can outgrow its width; a slideout or panel clips sideways, so leave it off there.
     *  Keep a fixed column non-hideable. */
    fixed?: boolean;
    group?: string;
    band?: 'money';
    identifier?: boolean;
}
import { type Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { type SortDir } from '../../views/dataTableColumn';
import type { ListNoun } from '../../reactiveQueryHandlers/listNarrowing';
import type { TableSource } from '../../views/tableFilterView';
import type { RowSelection } from '../../util/rowSelection.svelte';
declare function $$render<T extends object>(): {
    props: {
        columns: DataTableColumn<T>[];
        requiredFirstColumns?: number;
        rows: T[];
        rowKey?: keyof T & string;
        rowId?: (row: T) => string | number;
        allowSorting?: boolean;
        defaultSort?: {
            key: keyof T & string;
            direction: SortDir;
        };
        /** WHY: required, so every table remembers its sort and columns and names its Download file. */
        name: string;
        /** WHY: off where a caption describes the sort or a table is a one-off preview, so `defaultSort`
         *  and every column always come back. */
        remember?: boolean;
        /** WHY: only a list page or a list in a slideout draws the bar; a table in a Panel is short, so
         *  people read its rows and it gets none. */
        filter?: boolean;
        /** WHY: names what the box matches; the words "Filter" and "Search" are never used. */
        placeholder?: string;
        /** WHY: a list page's title, drawn at the start of the bar so title, count and filters share one line. */
        title?: string;
        /** WHY: a back link to the page a list was opened from, drawn before the title. */
        before?: Snippet;
        /** WHY: the page's help button, drawn after the title on the bar. */
        help?: Snippet;
        /** WHY: the page's one primary action, last on the bar. */
        trailing?: Snippet;
        /** WHY: a page's own control on the bar that asks the server another question (a date window). */
        extra?: Snippet;
        /** WHY: a page's error about the list (it failed to load, an action on a row failed) sits in the bar. */
        notice?: string;
        /** WHY: the list failed to load, so "No rows" under its error would be untrue; an action's error keeps it. */
        loadFailed?: boolean;
        subtitle?: string;
        /** WHY: what the rows are ("customer", "customers"): the bar then always counts them. Left out on a
         *  fixed list, whose size tells nobody anything. A `list` counts its own rows. */
        noun?: ListNoun;
        /** WHY: how many there are when the server sent only the first of them. */
        total?: number;
        /** WHY: the table fills a side panel, so its bar is the panel's header and closes it. */
        onclose?: () => void;
        /** WHY: the list's handler owns the box, the choices, the sort and Download (a list too big for
         *  the browser goes to the server), and `rows` is ignored for `list.rows`. */
        list?: TableSource<T>;
        /** WHY: the table is the page's body, so it draws the page's one scroller under its own bar
         *  and the box, the count and Download stay in reach while the rows scroll. */
        pageBody?: boolean;
        /** WHY: a page's line about the whole list (a definition, a row of role toggles) stays under its
         *  bar while the rows scroll; drawn only with `pageBody`. */
        pinned?: Snippet;
        empty?: string;
        loading?: boolean;
        cell?: Snippet<[column: DataTableColumn<T>, value: unknown, row: T]>;
        actions?: Snippet<[row: T]>;
        /** WHY: for a table whose rows people come to open: the buttons stay in view when the table is
         *  wider than its panel. */
        actionsFirst?: boolean;
        /** WHY: DataTable holds no expanded-row state: which row is expanded can gate a domain action,
         *  so the host derives `isExpanded` and passes it with `detail`. */
        detail?: Snippet<[row: T]>;
        isExpanded?: (row: T) => boolean;
        /** WHY: the caption is pinned chrome outside the scroll region; a plain `<p>` above a bare
         *  DataTable scrolls away on the first scroll. With `pageBody` it sits under the bar. */
        caption?: string;
        /** WHY: inside `<Panel>` (no flex height chain) a caption alone resolves to auto height, so
         *  `.dt-scroll` never scrolls and the sticky header loses its pin. Set this whenever the table
         *  sits in a Panel, with or without `caption`. */
        captionMaxHeight?: "sm" | "md" | "lg";
        rowAttrs?: (row: T) => HTMLAttributes<HTMLTableRowElement>;
        onrowclick?: (row: T) => void;
        /** WHY: the cut comes after sorting, so a sort still reaches every row, and counts, filters and
         *  Download stay true because every row is still held. The list header's count tells the cut. */
        maxRows?: number;
        waiting?: boolean;
        /** WHY: rows can be ticked for a selection bar; ticks are keyed by `rowKey` or `rowId`. */
        selection?: RowSelection<string | number>;
        /** WHY: names a row's tick for a screen reader ("Select line 3"). */
        selectLabel?: (row: T) => string;
        /** WHY: on a record page a column nobody filled only takes width from the filled ones, so it is
         *  left out; the column menu still lists it, and showing it lasts until the page is left. */
        hideEmptyColumns?: boolean;
    };
    exports: {};
    bindings: "";
    slots: {};
    events: {};
};
declare class __sveltets_Render<T extends object> {
    props(): ReturnType<typeof $$render<T>>['props'];
    events(): ReturnType<typeof $$render<T>>['events'];
    slots(): ReturnType<typeof $$render<T>>['slots'];
    bindings(): "";
    exports(): {};
}
interface $$IsomorphicComponent {
    new <T extends object>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<T>['bindings']>;
    } & ReturnType<__sveltets_Render<T>['exports']>;
    <T extends object>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}
declare const DataTable: $$IsomorphicComponent;
type DataTable<T extends object> = InstanceType<typeof DataTable<T>>;
export default DataTable;
