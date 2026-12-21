/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { detailHeaderDescriptionHandler as h } from './detailHeaderDescriptionHandler.svelte';

describe('detailHeaderDescriptionHandler', () => {
  test('detailHeaderDescriptionHandler_WhenTextIsMeasuredAsCutOff_ShouldOfferTheToggleOnlyThen', () => {
    const t = 'cut off text';
    expect(h.needsToggle(t)).toBe(false);
    h.reportOverflow(t, true);
    expect(h.needsToggle(t)).toBe(true);
    h.reportOverflow(t, false);
    expect(h.needsToggle(t)).toBe(false);
    expect(h.needsToggle(undefined)).toBe(false);
  });

  test('detailHeaderDescriptionHandler_WhenOneTextIsToggled_ShouldOpenAndCloseItWhileAnotherStaysClosed', () => {
    const a = 'a'.repeat(100);
    const b = 'b'.repeat(100);
    expect(h.isOpen(a)).toBe(false);
    h.toggle(a);
    expect(h.isOpen(a)).toBe(true);
    expect(h.isOpen(b)).toBe(false);
    h.toggle(a);
    expect(h.isOpen(a)).toBe(false);
  });

  test('detailHeaderDescriptionHandler_WhenOpenAndNothingOverflows_ShouldKeepTheToggleAndIgnoreTheMeasurement', () => {
    const t = 'long open text';
    h.reportOverflow(t, true);
    h.toggle(t);
    h.reportOverflow(t, false);
    expect(h.needsToggle(t)).toBe(true);
    h.toggle(t);
    expect(h.needsToggle(t)).toBe(true);
    h.reportOverflow(t, false);
    expect(h.needsToggle(t)).toBe(false);
  });
});
