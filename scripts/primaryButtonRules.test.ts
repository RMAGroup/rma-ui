/// <reference types="bun" />
import { expect, test } from 'bun:test';
import { isCheckedPath, primaryCount } from './primaryButtonRules';

test('primaryCount_WithOnePrimaryButton_ShouldReturnOne', () => {
  expect(primaryCount('<Button type="primary" ungated>Save</Button>')).toBe(1);
});

test('primaryCount_WithPrimaryButtonAndSubmitChecklist_ShouldReturnTwo', () => {
  expect(primaryCount('<Button type="primary" ungated>Save</Button>\n<SubmitChecklist items={[]} />')).toBe(2);
});

test('primaryCount_WithNewShipmentButtonAndDefaultButton_ShouldReturnOne', () => {
  expect(primaryCount('<NewShipmentButton />\n<Button ungated>Cancel</Button>')).toBe(1);
});

test('primaryCount_WithPrimaryInsideMarkupComment_ShouldReturnZero', () => {
  expect(primaryCount('<!-- <Button type="primary" ungated>Old</Button> -->')).toBe(0);
});

test('isCheckedPath_WithSvelteFileOutsideSrc_ShouldReturnFalse', () => {
  expect(isCheckedPath('scripts/Fixture.svelte')).toBe(false);
  expect(isCheckedPath('src/lib/pages/home/HomePage.svelte')).toBe(true);
});
