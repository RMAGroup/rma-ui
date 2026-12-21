export declare const WEB_SITE_URL_MAX_LENGTH = 2048;
export declare function webSiteUrlTooLong(input: string | null | undefined): boolean;
/** WHY: userinfo is rejected ("https://www.bank.com@evil.example" goes to evil.example), and the host
 *  needs two non-empty dot-separated labels, so "https://foo" and "http://localhost" fail. */
export declare function validWebSiteUrl(input: string | null | undefined): boolean;
/** WHY: no whitespace allowed, so "http://a.com / https://b.com" (two addresses in one field) does not
 *  link to the first; junk legacy values such as "-" and "N/A" return null. */
export declare function websiteLinkHref(raw: string | null | undefined): string | null;
