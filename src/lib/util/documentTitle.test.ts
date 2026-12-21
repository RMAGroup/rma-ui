/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { detailTabTitle, documentTitle } from './documentTitle';

const APP = 'Shipping — Local';

describe('detailTabTitle', () => {
  test('detailTabTitle_WithKindDetailAndTitle_ShouldJoinThemWithAppTitle', () => {
    expect(detailTabTitle('Vendor Request', '2026-266', 'Siam Harness', APP)).toBe(
      'Vendor Request 2026-266 · Siam Harness — Shipping — Local',
    );
  });
  test('detailTabTitle_WithKindAndNoDetail_ShouldJoinKindAndTitle', () => {
    expect(detailTabTitle('Bank', undefined, 'Kasikorn', APP)).toBe('Bank · Kasikorn — Shipping — Local');
  });
  test('detailTabTitle_WhenTitleIsTheKindOrEmpty_ShouldSayTheKindOnce', () => {
    expect(detailTabTitle('Bank', undefined, 'Bank', APP)).toBe('Bank — Shipping — Local');
    expect(detailTabTitle('Company', '01', '', APP)).toBe('Company 01 — Shipping — Local');
  });
});

describe('documentTitle', () => {
  test('documentTitle_WhenCreatedUpdatedAndDestroyed_ShouldSetUpdateAndRestoreTheFallback', () => {
    const doc = { title: 'start' };
    (globalThis as unknown as { document: unknown }).document = doc;
    try {
      const action = documentTitle({} as HTMLElement, { title: 'A', fallback: 'App' });
      expect(doc.title).toBe('A');
      action.update({ title: 'B', fallback: 'App2' });
      expect(doc.title).toBe('B');
      action.destroy();
      expect(doc.title).toBe('App2');
    } finally {
      delete (globalThis as unknown as { document?: unknown }).document;
    }
  });
});
