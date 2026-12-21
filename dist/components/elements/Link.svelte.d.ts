import type { Snippet } from 'svelte';
import type { ClassValue } from 'svelte/elements';
import { type AppPath, type AppPathParams, type LinkSearch, type ResolvedAppPath } from '../../rmaUi';
import type { IconName } from '../icons/Icon.svelte';
import { type DetailKind } from '../layout/detailKinds';
declare function $$render<U extends AppPath = ResolvedAppPath>(): {
    props: {
        path?: U | null | undefined;
        /** WHY: a caller with a route uses `path`, so the route stays compile-time checked. */
        href?: string | null;
        keepScroll?: boolean;
        children?: Snippet;
        text?: string;
        class?: ClassValue;
        variant?: "open" | "related";
        kind?: DetailKind;
        /** WHY: a labelled link that leads with an icon, as the Guide link on Home does. */
        icon?: IconName;
        testid?: string;
        title?: string;
        search?: LinkSearch;
        /** WHY: lands on a section or row of the target page, without the leading '#'. */
        hash?: string;
        onclick?: () => void;
        whenDenied?: "text" | "hide";
    } & (AppPathParams<U> extends never ? {
        params?: undefined;
    } : {
        params: AppPathParams<U>;
    });
    exports: {};
    bindings: "";
    slots: {};
    events: {};
};
declare class __sveltets_Render<U extends AppPath = ResolvedAppPath> {
    props(): ReturnType<typeof $$render<U>>['props'];
    events(): ReturnType<typeof $$render<U>>['events'];
    slots(): ReturnType<typeof $$render<U>>['slots'];
    bindings(): "";
    exports(): {};
}
interface $$IsomorphicComponent {
    new <U extends AppPath = ResolvedAppPath>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<U>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<U>['props']>, ReturnType<__sveltets_Render<U>['events']>, ReturnType<__sveltets_Render<U>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<U>['bindings']>;
    } & ReturnType<__sveltets_Render<U>['exports']>;
    <U extends AppPath = ResolvedAppPath>(internal: unknown, props: ReturnType<__sveltets_Render<U>['props']> & {}): ReturnType<__sveltets_Render<U>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}
declare const Link: $$IsomorphicComponent;
type Link<U extends AppPath = ResolvedAppPath> = InstanceType<typeof Link<U>>;
export default Link;
