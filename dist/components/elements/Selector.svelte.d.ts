import type { MarkKind } from '../../util/statusMarks';
declare function $$render<V extends string | number>(): {
    props: {
        items: {
            value: V;
            label: string;
            sublabel?: string;
            mark?: MarkKind;
            resting?: boolean;
        }[];
        value: V | null;
        onchange?: (value: V | null) => void;
        /** WHY: for a value the page filled in: picking the entry already shown says it is the person's own choice. */
        onrepick?: (value: V | null) => void;
        disabled?: boolean;
        loading?: boolean;
        /** WHY: also the first row, which stands for no choice ("All customers"). */
        placeholder?: string;
        id?: string;
        name?: string;
        title?: string;
        storageKey?: string;
        testid?: string;
        class?: string;
        size?: "xtra-small" | "small" | "medium" | "large";
        labelTitle?: boolean;
        fill?: boolean;
    };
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
declare const Selector: $$IsomorphicComponent;
type Selector<V extends string | number> = InstanceType<typeof Selector<V>>;
export default Selector;
