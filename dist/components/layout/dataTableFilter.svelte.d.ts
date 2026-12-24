import { ListNarrowing } from '../../reactiveQueryHandlers/listNarrowing.svelte';
import type { DataTableColumn } from './DataTable.svelte';
import { type ListCount } from '../../reactiveQueryHandlers/listCount';
import type { TableFilterView } from '../../views/tableFilterView';
import type { ListNoun } from '../../reactiveQueryHandlers/listNarrowing';
/** WHY: what the table knows about its rows: their noun, how many there are beyond `rows`, how many it draws. */
export interface RowCounting {
    noun?: ListNoun;
    total?: number;
    maxRows?: number;
    unread: boolean;
}
export declare class DataTableFilter<T extends object> implements TableFilterView {
    private readonly rows;
    private readonly visible;
    private readonly name;
    private readonly counting;
    constructor(rows: () => readonly T[], columns: () => DataTableColumn<T>[], visible: () => DataTableColumn<T>[], name: () => string, counting: () => RowCounting);
    readonly narrowing: ListNarrowing<T>;
    downloading: boolean;
    downloadError: string;
    private whole;
    private cap;
    /** WHY: a fixed list (settings) names no noun, and its size tells nobody anything until it is narrowed. */
    count: ListCount;
    countReserve: ListCount;
    canDownload: boolean;
    downloadTitle: string;
    emptyMessage: string;
    get text(): string;
    set text(value: string);
    get isNarrowed(): boolean;
    get facetViews(): import("../../reactiveQueryHandlers/listNarrowing").FacetView[];
    setFacet: (key: string, value: string | null) => void;
    clear: () => void;
    /** WHY: `ordered` is every matching row in the table's sort, not the rows drawn under `maxRows`. */
    download: (ordered: readonly T[]) => Promise<void>;
}
