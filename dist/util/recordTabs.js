/** WHY: the address wins, so a shared link opens its tab; without one the tab chosen last on this
 *  device, and the first tab when that one is not offered here. */
export function tabOf(tabs, section, remembered) {
    const offered = (value) => value !== null && tabs.includes(value);
    if (offered(section))
        return section;
    return offered(remembered) ? remembered : tabs[0];
}
export const sectionOfHash = (hash) => {
    const written = hash.replace(/^#/, '').split('/')[0];
    return written === '' ? null : decoded(written);
};
function decoded(written) {
    try {
        return decodeURIComponent(written);
    }
    catch {
        // CONTRACT(Browser): an address typed or cut by hand can hold a stray "%", which names no section.
        return null;
    }
}
/** WHY: a click on a link to the section already open does not change the address, so the page has to be told to land on it again. */
export const isLinkToSection = (link, pathname, section) => section !== null && link.pathname === pathname && sectionOfHash(link.hash) === section;
