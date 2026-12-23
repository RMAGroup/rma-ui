/** WHY: the address wins, so a shared link opens its tab; without one the tab chosen last on this
 *  device, and the first tab when that one is not offered here. */
export function tabOf<T extends string>(tabs: readonly T[], section: string | null, remembered: string | null): T {
  const offered = (value: string | null): value is T => value !== null && (tabs as readonly string[]).includes(value);
  if (offered(section)) return section;
  return offered(remembered) ? remembered : tabs[0];
}

export const sectionOfHash = (hash: string): string | null => {
  const written = hash.replace(/^#/, '').split('/')[0];
  return written === '' ? null : decoded(written);
};

function decoded(written: string): string | null {
  try {
    return decodeURIComponent(written);
  } catch {
    // CONTRACT(Browser): an address typed or cut by hand can hold a stray "%", which names no section.
    return null;
  }
}

/** WHY: a click on a link to the section already open does not change the address, so the page has to be told to land on it again. */
export const isLinkToSection = (link: { pathname: string; hash: string }, pathname: string, section: string | null): boolean =>
  section !== null && link.pathname === pathname && sectionOfHash(link.hash) === section;
