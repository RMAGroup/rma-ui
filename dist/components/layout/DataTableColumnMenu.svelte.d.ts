import type { DataTableColumn } from './DataTable.svelte';
declare function $$render<T extends object>(): {
    props: {
        columns: DataTableColumn<T>[];
        hiddenColumns: Set<string>;
        requiredIds: ReadonlySet<string>;
        revealAllColumns: boolean;
        anchor: HTMLElement;
        ontogglecolumn: (col: DataTableColumn<T>) => void;
        ontogglerevealall: () => void;
        onclose: () => void;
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
declare const DataTableColumnMenu: $$IsomorphicComponent;
type DataTableColumnMenu<T extends object> = InstanceType<typeof DataTableColumnMenu<T>>;
export default DataTableColumnMenu;
