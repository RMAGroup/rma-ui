import type { MarkKind } from '../../util/statusMarks';
interface Option<V> {
    value: V;
    label: string;
    count?: number;
    mark?: MarkKind | null;
    attention?: boolean;
}
interface Props<V> {
    options: Option<V>[];
    value: V | null;
    onchange: (value: V) => void;
    disabled?: boolean;
    look?: 'pill' | 'stages';
    testid?: string;
}
declare function $$render<V extends string | number>(): {
    props: Props<V>;
    exports: {};
    bindings: "";
    slots: {};
    events: {};
};
declare class __sveltets_Render<V extends string | number> {
    props(): ReturnType<typeof $$render<V>>['props'];
    events(): ReturnType<typeof $$render<V>>['events'];
    slots(): ReturnType<typeof $$render<V>>['slots'];
    bindings(): "";
    exports(): {};
}
interface $$IsomorphicComponent {
    new <V extends string | number>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<V>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<V>['props']>, ReturnType<__sveltets_Render<V>['events']>, ReturnType<__sveltets_Render<V>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<V>['bindings']>;
    } & ReturnType<__sveltets_Render<V>['exports']>;
    <V extends string | number>(internal: unknown, props: ReturnType<__sveltets_Render<V>['props']> & {}): ReturnType<__sveltets_Render<V>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}
declare const SegmentedControl: $$IsomorphicComponent;
type SegmentedControl<V extends string | number> = InstanceType<typeof SegmentedControl<V>>;
export default SegmentedControl;
