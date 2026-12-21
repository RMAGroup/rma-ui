// WHY: pure, so the router's landing hook and plain .ts modules read tabs without importing Tabs.svelte.
/** WHY: the digit requirement keeps plain words such as "shipments" static; without it every pattern
 *  collapses to "/". A record number in the base path is dropped, so every record's tabs share one memory. */
export function tabsRoutePattern(basePath) {
    const segments = basePath.split('/').filter((segment) => segment.length > 0);
    const staticSegments = segments.filter((segment) => !/^\d+$/.test(segment) && !/^(?=.*\d)[A-Z0-9-]{5,}$/i.test(segment));
    return '/' + staticSegments.join('/');
}
export function tabsMemoryKey(storageId, routeBasePath) {
    return routeBasePath ? `tabs-${tabsRoutePattern(routeBasePath)}` : `tabs-${storageId}`;
}
export const tabsFoldKey = (storageId) => `tabs-collapsed-${storageId}`;
