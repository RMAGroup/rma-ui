/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { validWebSiteUrl, websiteLinkHref, WEB_SITE_URL_MAX_LENGTH } from './webSiteUrl';

describe('validWebSiteUrl', () => {
  test('validWebSiteUrl_WithWellFormedHttpUrls_ShouldAccept', () => {
    for (const value of [
      'https://www.example.com',
      'http://example.com',
      'HTTPS://Example.com/path?q=1#x',
      'https://example.co.th:8443/a',
      'https://1.2.3.4',
      '  https://example.com  ',
      'HTTPS://WWW.ACME.IO',
      'https://acme.co.th:8443/',
    ]) {
      expect(validWebSiteUrl(value), value).toBe(true);
    }
  });

  test('validWebSiteUrl_WithMalformedOrUnsafeValues_ShouldRefuse', () => {
    for (const value of [
      '',
      '   ',
      'https://foo',
      'https://foo.',
      'https://.foo.com',
      'https://foo..com',
      'www.foo.com',
      'foo.com',
      'ftp://foo.com',
      'http:/foo.com',
      'https://',
      'https://exa mple.com',
      'mailto:a@b.com',
      'https://www.bank.com@evil.example',
      'https://user:pass@example.com',
      'file:///c:/x',
      'http://localhost',
    ]) {
      expect(validWebSiteUrl(value), value).toBe(false);
    }
  });

  test('validWebSiteUrl_WithNullOrUndefined_ShouldRefuse', () => {
    expect(validWebSiteUrl(null)).toBe(false);
    expect(validWebSiteUrl(undefined)).toBe(false);
  });

  test('validWebSiteUrl_WithLengthAtOrOverCap_ShouldAcceptAtAndRefuseOver', () => {
    const base = 'https://example.com/';
    expect(validWebSiteUrl(base + 'a'.repeat(WEB_SITE_URL_MAX_LENGTH - base.length))).toBe(true);
    expect(validWebSiteUrl(base + 'a'.repeat(WEB_SITE_URL_MAX_LENGTH - base.length + 1))).toBe(false);
  });
});

describe('websiteLinkHref', () => {
  test('websiteLinkHref_WithUrlOrBareDomain_ShouldLinkItAddingHttpsWhenMissing', () => {
    for (const [value, href] of [
      ['www.volvo.com', 'https://www.volvo.com'],
      ['ksgglass.com', 'https://ksgglass.com'],
      ['Http://www.tongda.cc', 'Http://www.tongda.cc'],
      ['https://www.example.com', 'https://www.example.com'],
      ['  www.volvo.com  ', 'https://www.volvo.com'],
      ['https://www.en-tech.ac.th/%E0%B8%AB/5c2d', 'https://www.en-tech.ac.th/%E0%B8%AB/5c2d'],
      ['https://www.facebook.com/somepage', 'https://www.facebook.com/somepage'],
      ['http://127.0.0.1:7950', 'http://127.0.0.1:7950'],
    ] as const) {
      expect(websiteLinkHref(value), value).toBe(href);
    }
  });

  test('websiteLinkHref_WithPlaceholderOrMultipleOrUnsafeValues_ShouldReturnNull', () => {
    for (const value of [
      '-',
      '//',
      'N/A',
      'NA',
      'xxx',
      '------',
      'http://www.bayer.com  / https://www.dksh.com/th-en/home/dksh-group',
      'www.a.com www.b.com',
      'ftp://foo.com',
      'https://www.bank.com@evil.example',
      '',
      '   ',
    ]) {
      expect(websiteLinkHref(value), value).toBeNull();
    }
  });

  test('websiteLinkHref_WithNullOrUndefined_ShouldReturnNull', () => {
    expect(websiteLinkHref(null)).toBeNull();
    expect(websiteLinkHref(undefined)).toBeNull();
  });
});
