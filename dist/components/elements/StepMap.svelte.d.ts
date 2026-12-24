import type { StepMapDrawingName } from './StepMapDrawing.svelte';
export interface StepMapColumn<C extends string = string> {
    id: C;
    label: string;
    drawing: StepMapDrawingName;
}
/** WHY: only what is drawn differently; why a step is done, and the words for it (`note`), are the app's. */
export type StepMapStepState = 'done' | 'here' | 'by-app';
export interface StepMapStep<S extends string = string> {
    id: S;
    title: string;
    note?: string | null;
    state?: StepMapStepState;
}
/** WHY: a person with nothing to do on a path still has a place on it, which says why. */
export type StepMapCell<S extends string = string> = StepMapStep<S> | {
    gap: string;
};
export interface StepMapRow<C extends string = string, S extends string = string> {
    id: string;
    label: string;
    /** WHY: by column, not in order, so a step cannot land under the wrong person and no place is left out. */
    cells: Record<C, StepMapCell<S>>;
    result: string;
    reached?: boolean;
}
import type { Snippet } from 'svelte';
declare function $$render<C extends string, S extends string>(): {
    props: {
        columns: readonly StepMapColumn<C>[];
        resultLabel: string;
        rows: readonly StepMapRow<NoInfer<C>, S>[];
        selected?: NoInfer<S> | null;
        /** WHY: left off, the map is a picture: its steps are not buttons and do not look like them. */
        onpick?: (id: NoInfer<S>) => void;
        /** WHY: drawn under the map in the same card; what is in it, and in how many columns, is the app's. */
        detail?: Snippet;
    };
    exports: {};
    bindings: "";
    slots: {};
    events: {};
};
declare class __sveltets_Render<C extends string, S extends string> {
    props(): ReturnType<typeof $$render<C, S>>['props'];
    events(): ReturnType<typeof $$render<C, S>>['events'];
    slots(): ReturnType<typeof $$render<C, S>>['slots'];
    bindings(): "";
    exports(): {};
}
interface $$IsomorphicComponent {
    new <C extends string, S extends string>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<C, S>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<C, S>['props']>, ReturnType<__sveltets_Render<C, S>['events']>, ReturnType<__sveltets_Render<C, S>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<C, S>['bindings']>;
    } & ReturnType<__sveltets_Render<C, S>['exports']>;
    <C extends string, S extends string>(internal: unknown, props: ReturnType<__sveltets_Render<C, S>['props']> & {}): ReturnType<__sveltets_Render<C, S>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any, any>['bindings']>;
}
declare const StepMap: $$IsomorphicComponent;
type StepMap<C extends string, S extends string> = InstanceType<typeof StepMap<C, S>>;
export default StepMap;
