import type { Snippet } from 'svelte';
import type { DataTableColumn } from './DataTable.svelte';
import { type ColumnPlace } from '../../views/dataTableColumn';
declare function $$render<T extends object>(): {
    props: {
        col: DataTableColumn<T>;
        row: T;
        place?: ColumnPlace;
        /** WHY: a `person` / `people` column ignores it, so a name never skips the person slideout. */
        cell?: Snippet<[column: DataTableColumn<T>, value: unknown, row: T]>;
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
declare const DataTableCell: $$IsomorphicComponent;
type DataTableCell<T extends object> = InstanceType<typeof DataTableCell<T>>;
export default DataTableCell;
