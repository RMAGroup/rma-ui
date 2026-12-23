/** WHY: the address wins, so a shared link opens its tab; without one the tab chosen last on this
 *  device, and the first tab when that one is not offered here. */
export declare function tabOf<T extends string>(tabs: readonly T[], section: string | null, remembered: string | null): T;
export declare const sectionOfHash: (hash: string) => string | null;
/** WHY: a click on a link to the section already open does not change the address, so the page has to be told to land on it again. */
export declare const isLinkToSection: (link: {
    pathname: string;
    hash: string;
}, pathname: string, section: string | null) => boolean;
