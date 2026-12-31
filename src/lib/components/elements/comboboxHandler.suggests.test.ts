/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { ComboboxHandler } from './comboboxHandler.svelte';

const items = [
  { value: '7100412', code: '', label: '7100412', sublabel: 'WIP 48210' },
  { value: '7100588', code: '', label: '7100588', sublabel: 'WIP 48377' },
];

function opened(options: { suggests?: boolean; allowFreeText?: boolean } = { suggests: true }) {
  const h = new ComboboxHandler<string>({ showCode: false, ...options });
  h.setItems(items);
  h.setSelected('scan0042');
  h.handleFocus();
  return h;
}
const press = (h: ComboboxHandler<string>, key: string) => {
  const said: (string | null)[] = [];
  h.handleKeydown({ key } as KeyboardEvent, (v) => said.push(v));
  return said;
};

describe('ComboboxHandler', () => {
  test('ComboboxHandler_WhenSuggestionsOpen_ShouldOfferEveryEntryAndMarkNoneOfThem', () => {
    const h = opened();
    expect([h.filtered.length, h.effectiveHighlightedIndex, h.inputText]).toEqual([2, -1, 'scan0042']);
  });

  test('ComboboxHandler_WhenSuggestionsAreTypedInto_ShouldNarrowByNumberOrBySublabel', () => {
    const h = opened();
    h.handleInput('48377');
    expect(h.filtered.map((i) => i.value)).toEqual(['7100588']);
  });

  test('ComboboxHandler_WhenTypedTextMatchesOneSuggestion_ShouldKeepTheTypedTextOnEnter', () => {
    const h = opened();
    h.handleInput('710041');
    expect([press(h, 'Enter'), h.inputText]).toEqual([['710041'], '710041']);
  });

  test('ComboboxHandler_WhenASuggestionIsReachedWithTheArrow_ShouldTakeItOnEnter', () => {
    const h = opened();
    press(h, 'ArrowDown');
    expect([press(h, 'Enter'), h.inputText]).toEqual([['7100412'], '7100412']);
  });

  test('ComboboxHandler_WhenSuggestionsAreLeftUntouched_ShouldKeepTheTextOnEnter', () => {
    const h = opened();
    expect(press(h, 'Enter')).toEqual(['scan0042']);
  });

  test('ComboboxHandler_WithFreeTextOnly_ShouldStillOpenOnTheMatchesOfItsText', () => {
    expect(opened({ allowFreeText: true }).filtered).toEqual([]);
  });
});
