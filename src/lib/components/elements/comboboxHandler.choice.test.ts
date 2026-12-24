/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { ComboboxHandler } from './comboboxHandler.svelte';

const items = ['Recent', 'Customer', 'Operator'].map((label) => ({ value: label, code: '', label }));

function opened(options: { choice: boolean }) {
  const h = new ComboboxHandler<string>({ showCode: false, ...options });
  h.setItems(items);
  h.setSelected('Customer');
  h.handleFocus();
  return h;
}

describe('ComboboxHandler', () => {
  test('ComboboxHandler_WhenAChoiceOpens_ShouldOfferEveryEntryAndMarkTheChosenOne', () => {
    const h = opened({ choice: true });
    expect(h.filtered).toHaveLength(3);
    expect(h.effectiveHighlightedIndex).toBe(1);
  });

  test('ComboboxHandler_WhenAChoiceIsTypedInto_ShouldNarrowToTheMatches', () => {
    const h = opened({ choice: true });
    h.handleInput('op');
    expect(h.filtered.map((i) => i.value)).toEqual(['Operator']);
    expect(h.effectiveHighlightedIndex).toBe(0);
  });

  test('ComboboxHandler_WithoutChoice_ShouldStillOpenOnTheMatchesOfItsText', () => {
    expect(opened({ choice: false }).filtered.map((i) => i.value)).toEqual(['Customer']);
  });
});
