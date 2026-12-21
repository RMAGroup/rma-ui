import { ListNarrowing } from '../../reactiveQueryHandlers/listNarrowing.svelte';
import type { DataTableColumn } from './DataTable.svelte';
import type { TableFilterView } from '../../views/tableFilterView';
export declare class DataTableFilter<T extends object> implements TableFilterView {
    private readonly rows;
    private readonly visible;
    private readonly name;
    constructor(rows: () => readonly T[], columns: () => DataTableColumn<T>[], visible: () => DataTableColumn<T>[], name: () => string);
    readonly narrowing: ListNarrowing<T>;
    downloading: boolean;
    downloadError: string;
    /** WHY: Autoline's habit: the count appears only while it says something the rows do not. */
    countText: string;
    countReserve: string;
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
