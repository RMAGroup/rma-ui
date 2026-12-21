export const WEB_SITE_URL_MAX_LENGTH = 2048;

export function webSiteUrlTooLong(input: string | null | undefined): boolean {
  return (input ?? '').trim().length > WEB_SITE_URL_MAX_LENGTH;
}

/** WHY: userinfo is rejected ("https://www.bank.com@evil.example" goes to evil.example), and the host
 *  needs two non-empty dot-separated labels, so "https://foo" and "http://localhost" fail. */
export function validWebSiteUrl(input: string | null | undefined): boolean {
  const value = (input ?? '').trim();
  if (value.length === 0 || value.length > WEB_SITE_URL_MAX_LENGTH) return false;
  // CONTRACT(Browser): the URL parser alone would also accept "http:/x.com".
  if (!/^https?:\/\//i.test(value)) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
  if (url.username.length > 0 || url.password.length > 0) return false;
  const labels = url.hostname.split('.');
  return labels.length >= 2 && labels.every((label) => label.length > 0);
}

/** WHY: no whitespace allowed, so "http://a.com / https://b.com" (two addresses in one field) does not
 *  link to the first; junk legacy values such as "-" and "N/A" return null. */
export function websiteLinkHref(raw: string | null | undefined): string | null {
  const value = (raw ?? '').trim();
  if (value.length === 0 || /\s/.test(value)) return null;
  const href = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  return validWebSiteUrl(href) ? href : null;
}
