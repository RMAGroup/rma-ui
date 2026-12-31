/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import Combobox from './Combobox.svelte';

const inputOf = (props: Record<string, unknown>): string => {
  const { body } = render(Combobox as unknown as Component<Record<string, unknown>>, { props: { items: [], value: 'scan0042', ...props } });
  return /<input[^>]*>/.exec(body)?.[0] ?? '';
};

describe('Combobox', () => {
  test('Combobox_WithNothingToSuggest_ShouldBeAPlainTextBox', () => {
    expect(inputOf({ suggests: true })).not.toMatch(/role=|aria-(expanded|haspopup|controls|autocomplete)=/);
  });

  test('Combobox_WithSuggestions_ShouldSayItHasAList', () => {
    expect(inputOf({ suggests: true, items: [{ value: '7100412', code: '', label: '7100412' }] })).toMatch(/role="combobox"/);
  });

  test('Combobox_WithAnEmptyListThatSuggestsNothing_ShouldStillSayItHasAList', () => {
    expect(inputOf({})).toMatch(/role="combobox"/);
  });
});
