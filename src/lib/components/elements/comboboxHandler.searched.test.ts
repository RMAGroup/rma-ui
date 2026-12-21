/// <reference types="bun" />
import { expect, test } from 'bun:test';
import { ComboboxHandler } from './comboboxHandler.svelte';

const port = { value: 420, code: 'THLCH', label: 'Laem Chabang Port', sublabel: 'Sea port' };
const airport = { value: 7, code: 'THBKK', label: 'Suvarnabhumi Airport', sublabel: 'Airport' };

test('ComboboxHandler_WithSearchedItems_ShouldShowThemAsGivenWhateverIsTyped', () => {
  const h = new ComboboxHandler<number>({ searched: true });
  h.setItems([port, airport]);
  h.handleInput('laem chabang');
  expect(h.filtered.map((i) => i.value)).toEqual([420, 7]);
});

test('ComboboxHandler_WhenAChosenItemLeavesASearchedList_ShouldKeepItsLabel', () => {
  const h = new ComboboxHandler<number>({ searched: true });
  h.setItems([port]);
  h.selectItem(port, () => {});
  h.handleFocus();
  h.setItems([airport]);
  h.close();
  expect(h.inputText).toBe('THLCH — Laem Chabang Port');
});

test('ComboboxHandler_WithAKnownSelectedItemNotInTheList_ShouldShowItsLabel', () => {
  const h = new ComboboxHandler<number>({ searched: true });
  h.setSelected(420);
  h.setKnownSelectedItem(port);
  expect(h.inputText).toBe('THLCH — Laem Chabang Port');
});
