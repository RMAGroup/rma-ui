import type { DataTableColumn } from './DataTable.svelte';
import { type SortDir, type TableLayout } from '../../views/dataTableColumn';
declare function $$render<T extends object>(): {
    props: {
        visibleColumns: DataTableColumn<T>[];
        layout: TableLayout;
        sortKey: (keyof T & string) | null;
        sortDir: SortDir;
        isSortable: (col: DataTableColumn<T>) => boolean;
        hasActions: boolean;
        actionsFirst: boolean;
        hasToggleableColumns: boolean;
        hiddenColumns: Set<string>;
        gearCell?: HTMLElement;
        selectAll?: {
            checked: boolean;
            onchange: (on: boolean) => void;
        };
        onsort: (col: DataTableColumn<T>) => void;
        ontogglecolumnmenu: (e: MouseEvent) => void;
    };
    exports: {};
    bindings: "gearCell";
    slots: {};
    events: {};
};
declare class __sveltets_Render<T extends object> {
    props(): ReturnType<typeof $$render<T>>['props'];
    events(): ReturnType<typeof $$render<T>>['events'];
    slots(): ReturnType<typeof $$render<T>>['slots'];
    bindings(): "gearCell";
    exports(): {};
}
interface $$IsomorphicComponent {
    new <T extends object>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<T>['bindings']>;
    } & ReturnType<__sveltets_Render<T>['exports']>;
    <T extends object>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}
declare const DataTableHeader: $$IsomorphicComponent;
type DataTableHeader<T extends object> = InstanceType<typeof DataTableHeader<T>>;
export default DataTableHeader;
