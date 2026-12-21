export type TabsOrientation = 'horizontal' | 'vertical';
export type TabItem = {
    key: string;
    label: string;
    subtitle?: string;
    /** WHY: vertical tabs head each run of one group with its name; horizontal ones round its ends. */
    group?: string;
};
export type TabRouteConfig = {
    [tabKey: string]: string;
};
/** WHY: the digit requirement keeps plain words such as "shipments" static; without it every pattern
 *  collapses to "/". A record number in the base path is dropped, so every record's tabs share one memory. */
export declare function tabsRoutePattern(basePath: string): string;
export declare function tabsMemoryKey(storageId: string, routeBasePath?: string): string;
export declare const tabsFoldKey: (storageId: string) => string;
