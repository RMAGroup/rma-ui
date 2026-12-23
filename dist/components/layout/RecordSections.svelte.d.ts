import type { Snippet } from 'svelte';
import type { RecordMeasurement } from '../../util/recordLayoutFit';
import type { SectionLinkView } from '../../views/sectionLinkView';
declare function $$render<Id extends string>(): {
    props: {
        sections: (Pick<SectionLinkView, "count" | "label" | "missing" | "empty"> & {
            id: Id;
        })[];
        measureKey: string | null;
        dataVersion: string;
        settledKey: string | null;
        onmeasure: (key: string, measurement: RecordMeasurement) => void;
        section: Snippet<[Id]>;
        emptyActions?: Snippet<[Id]>;
        register?: (anchorId: string, el: Element | null, previous?: Element) => void;
        /** WHY: false where each section's Panel is already titled, so a name is never written twice. */
        headings?: boolean;
    };
    exports: {};
    bindings: "";
    slots: {};
    events: {};
};
declare class __sveltets_Render<Id extends string> {
    props(): ReturnType<typeof $$render<Id>>['props'];
    events(): ReturnType<typeof $$render<Id>>['events'];
    slots(): ReturnType<typeof $$render<Id>>['slots'];
    bindings(): "";
    exports(): {};
}
interface $$IsomorphicComponent {
    new <Id extends string>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<Id>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<Id>['props']>, ReturnType<__sveltets_Render<Id>['events']>, ReturnType<__sveltets_Render<Id>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<Id>['bindings']>;
    } & ReturnType<__sveltets_Render<Id>['exports']>;
    <Id extends string>(internal: unknown, props: ReturnType<__sveltets_Render<Id>['props']> & {}): ReturnType<__sveltets_Render<Id>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}
declare const RecordSections: $$IsomorphicComponent;
type RecordSections<Id extends string> = InstanceType<typeof RecordSections<Id>>;
export default RecordSections;
