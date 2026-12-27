import type { Component } from 'svelte';
import type { PathParams } from 'sv-router';
import type { DetailKindInfo } from './components/layout/detailKinds';
/**
 * WHY: an app names its own route, operation and detail-kind types here by declaration merging, so
 * Link, Button and DetailHeader check them at compile time:
 * `declare module '@rmagroup/ui/rmaUi.js' { interface Register { appPath: AppPath; mutationName: MutationName; detailKind: DetailKind } }`.
 */
export interface Register {
}
type Registered<K extends string, Fallback> = Register extends {
    [P in K]: infer T;
} ? T : Fallback;
export type AppPath = Registered<'appPath', string>;
export type ResolvedAppPath = Registered<'resolvedAppPath', Exclude<AppPath, `${string}:${string}`>>;
export type AppPathParams<U extends string> = PathParams<U>;
export type MutationName = Registered<'mutationName', string>;
export type DetailKind = Registered<'detailKind', string>;
export type LinkSearch = Record<string, string | number | boolean> | string;
export interface RmaUiRouter {
    /** WHY: read inside an effect or a derived, so it must read the app router's reactive state. */
    pathname(): string;
    navigate(href: string): void;
    href(path: string, options?: {
        params?: Record<string, string>;
        search?: LinkSearch;
    }): string;
    /** WHY: a link to a page the user may not open renders as text, so no link leads where the menus hide. */
    canOpen(href: string): boolean;
}
export interface RmaUiAccess {
    canPerform(operation: MutationName): boolean;
    loaded(): boolean;
    afterAction: {
        readonly locked: boolean;
        readonly notice: string | undefined;
    };
    /** WHY: why this operation is off on the record shown (a locked shipment); undefined leaves it on. */
    recordBlock?(operation: MutationName): string | undefined;
}
export interface RmaUiApp {
    readOnlyMode(): boolean;
    /** WHY: the browser tab's suffix ("Shipping · Staging"), composed by the app. */
    title(): string;
}
export interface PersonNameProps {
    id?: number | null;
    name: string;
    truncate?: number;
    short?: boolean;
    class?: string;
}
export interface RmaUiComponents {
    PersonName?: Component<PersonNameProps>;
    AppDataTableCell?: Component<{
        col: never;
        row: never;
    }>;
    hasAppCell?: (col: object) => boolean;
}
export interface RmaUiDisplay {
    /** WHY: true copies a value on click with no icon beside it (ship-client); false keeps the copy icon (vp-client). */
    copyOnClick: boolean;
    /** WHY: a table column of names shows "Arunroje P." when true, the whole name when false. */
    tableNamesShort: boolean;
}
export interface RmaUiConfig {
    router: RmaUiRouter;
    access: RmaUiAccess;
    app: RmaUiApp;
    detailKinds: Readonly<Record<string, DetailKindInfo>>;
    components: RmaUiComponents;
    display: RmaUiDisplay;
}
export type RmaUiOptions = {
    [K in keyof RmaUiConfig]?: K extends 'detailKinds' ? RmaUiConfig[K] : Partial<RmaUiConfig[K]>;
};
export declare function configureRmaUi(options: RmaUiOptions): void;
export declare function rmaUi(): RmaUiConfig;
export {};
