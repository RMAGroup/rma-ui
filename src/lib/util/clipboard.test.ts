/// <reference types="bun" />
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { copyToClipboard } from './clipboard';

const nav = globalThis.navigator as unknown as { clipboard?: unknown };
let written: string[] = [];
let hadClipboard = false;
let previous: unknown;

beforeEach(() => {
  written = [];
  hadClipboard = 'clipboard' in nav;
  previous = nav.clipboard;
  Object.defineProperty(nav, 'clipboard', {
    configurable: true,
    value: { writeText: async (text: string) => void written.push(text) },
  });
});

afterEach(() => {
  if (hadClipboard) Object.defineProperty(nav, 'clipboard', { configurable: true, value: previous });
  else delete nav.clipboard;
});

describe('copyToClipboard', () => {
  test('copyToClipboard_WithNonBreakingSpaceBeforeDashOrDot_ShouldWritePlainSpaces', async () => {
    expect(await copyToClipboard('ME\u00A0— RMA Group\u00A0· Supplier')).toBe(true);
    expect(written).toEqual(['ME — RMA Group · Supplier']);
    expect(written[0]).not.toContain('\u00A0');
  });

  test('copyToClipboard_WithOtherText_ShouldWriteItAsGiven', async () => {
    await copyToClipboard('Tax ID\t0105548060235\nสวัสดี');
    expect(written).toEqual(['Tax ID\t0105548060235\nสวัสดี']);
  });

  test('copyToClipboard_WithEmptyText_ShouldCopyNothing', async () => {
    expect(await copyToClipboard('')).toBe(false);
    expect(written).toEqual([]);
  });

  test('copyToClipboard_WhenClipboardRefuses_ShouldQuietlyReturnFalse', async () => {
    Object.defineProperty(nav, 'clipboard', {
      configurable: true,
      value: { writeText: async () => Promise.reject(new Error('denied')) },
    });
    expect(await copyToClipboard('x')).toBe(false);
  });
});
