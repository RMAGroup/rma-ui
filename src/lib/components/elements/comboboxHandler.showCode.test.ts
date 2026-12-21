/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { ComboboxHandler } from './comboboxHandler.svelte';

const items = [
  { value: 'A', code: 'VendorCompanyAuthorizer', label: 'Vendor Company Approver' },
  { value: 'B', code: 'VendorEditor', label: 'Vendor editor' },
];

describe('ComboboxHandler', () => {
  test('ComboboxHandler_WithShowCodeLeftOut_ShouldShowCodeDashLabelAndMatchTheCode', () => {
    const h = new ComboboxHandler<string>();
    h.setItems(items);
    h.selectItem(items[0], () => {});
    expect(h.inputText).toContain('VendorCompanyAuthorizer');
    h.inputText = 'VendorE';
    expect(h.filtered.map((i) => i.value)).toEqual(['B']);
  });

  test('ComboboxHandler_WithShowCodeFalse_ShouldShowAndMatchOnlyTheName', () => {
    const h = new ComboboxHandler<string>({ showCode: false });
    h.setItems(items);
    h.selectItem(items[0], () => {});
    expect(h.inputText).toBe('Vendor Company Approver');
    h.setSelected('B');
    expect(h.selectedLabel).toBe('Vendor editor');
    h.inputText = 'Authorizer';
    expect(h.filtered).toEqual([]);
    h.inputText = 'editor';
    expect(h.filtered.map((i) => i.value)).toEqual(['B']);
  });

  test('ComboboxHandler_WhenAnItemIsSelected_ShouldHoldPlainSpacesNotNoBreakSpacesInTheInputText', () => {
    const h = new ComboboxHandler<string>();
    h.setItems([{ value: 'A', code: '01', label: 'RMA Automotive' }]);
    h.selectItem({ value: 'A', code: '01', label: 'RMA Automotive' }, () => {});
    expect(h.inputText).toBe('01 — RMA Automotive');
    expect(h.inputText).not.toContain('\u00A0');
  });
});
