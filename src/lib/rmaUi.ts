import type { Component } from 'svelte';
import type { PathParams } from 'sv-router';
import type { DetailKindInfo } from '$lib/components/layout/detailKinds';

// WHY: one module-level setting, not Svelte context: the plain .ts handlers and the server-rendered
// tests that read it have no component tree. Each app calls configureRmaUi once, before it mounts.

/**
 * WHY: an app names its own route, operation and detail-kind types here by declaration merging, so
 * Link, Button and DetailHeader check them at compile time:
 * `declare module '@rmagroup/ui/rmaUi.js' { interface Register { appPath: AppPath; mutationName: MutationName; detailKind: DetailKind } }`.
 */
export interface Register {}

type Registered<K extends string, Fallback> = Register extends { [P in K]: infer T } ? T : Fallback;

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
  href(path: string, options?: { params?: Record<string, string>; search?: LinkSearch }): string;
  /** WHY: a link to a page the user may not open renders as text, so no link leads where the menus hide. */
  canOpen(href: string): boolean;
}

export interface RmaUiAccess {
  canPerform(operation: MutationName): boolean;
  loaded(): boolean;
  afterAction: { readonly locked: boolean; readonly notice: string | undefined };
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
  // MUST-MATCH(src/lib/components/layout/DataTableCell.svelte): the props an app cell receives.
  AppDataTableCell?: Component<{ col: never; row: never }>;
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

function fillParams(path: string, params: Record<string, string> = {}): string {
  return path.replace(/:([A-Za-z0-9_]+)/g, (_, name: string) => encodeURIComponent(params[name] ?? ''));
}

function searchText(search: LinkSearch | undefined): string {
  if (search === undefined) return '';
  const text = typeof search === 'string' ? search.replace(/^\?/, '') : new URLSearchParams(Object.entries(search).map(([k, v]) => [k, String(v)])).toString();
  return text === '' ? '' : `?${text}`;
}

// WHY: access fails closed, so an app that forgets to configure shows no gated button; the server
// stays authoritative either way.
function defaults(): RmaUiConfig {
  return {
    router: {
      pathname: () => globalThis.location?.pathname ?? '/',
      navigate: (href) => globalThis.location?.assign(href),
      href: (path, options) => fillParams(path, options?.params) + searchText(options?.search),
      canOpen: () => true,
    },
    access: {
      canPerform: () => false,
      loaded: () => false,
      afterAction: { locked: false, notice: undefined },
    },
    app: { readOnlyMode: () => false, title: () => '' },
    detailKinds: {},
    components: {},
    display: { copyOnClick: false, tableNamesShort: false },
  };
}

let config: RmaUiConfig = defaults();

export function configureRmaUi(options: RmaUiOptions): void {
  const base = defaults();
  config = {
    router: { ...base.router, ...options.router },
    access: { ...base.access, ...options.access },
    app: { ...base.app, ...options.app },
    detailKinds: options.detailKinds ?? base.detailKinds,
    components: { ...base.components, ...options.components },
    display: { ...base.display, ...options.display },
  };
}

export function rmaUi(): RmaUiConfig {
  return config;
}
