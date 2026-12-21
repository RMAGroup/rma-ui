/// <reference types="bun" />
import { expect, test } from 'bun:test';
import { ANY_DAYS, CHOSEN_DAYS, dayChoiceItems, dayChoiceOf, dayPresets } from './dayPresets';

const today = new Date(2026, 0, 3);

test('dayPresets_ForAPastColumn_ShouldEndToday', () => {
  expect(dayPresets(false, today)).toEqual([
    { value: 'last7', label: 'Last 7 days', from: '2025-12-28', to: '2026-01-03' },
    { value: 'last30', label: 'Last 30 days', from: '2025-12-05', to: '2026-01-03' },
    { value: 'month', label: 'This month', from: '2026-01-01', to: '2026-01-03' },
    { value: 'year', label: 'This year', from: '2026-01-01', to: '2026-01-03' },
  ]);
});

test('dayPresets_ForAColumnAhead_ShouldStartToday', () => {
  expect(dayPresets(true, today)).toEqual([
    { value: 'next7', label: 'Next 7 days', from: '2026-01-03', to: '2026-01-09' },
    { value: 'next30', label: 'Next 30 days', from: '2026-01-03', to: '2026-02-01' },
    { value: 'month', label: 'This month', from: '2026-01-01', to: '2026-01-31' },
  ]);
});

test('dayChoiceItems_WithPresets_ShouldOfferAnyDayFirstAndChoosingLast', () => {
  const values = dayChoiceItems(dayPresets(false, today)).map((i) => i.value);
  expect(values).toEqual([ANY_DAYS, 'last7', 'last30', 'month', 'year', CHOSEN_DAYS]);
});

test('dayChoiceOf_WithNoDaysAPresetOrOtherDays_ShouldNameTheChoice', () => {
  const presets = dayPresets(false, today);
  expect(dayChoiceOf(presets, '', '')).toBe(ANY_DAYS);
  expect(dayChoiceOf(presets, '2025-12-28', '2026-01-03')).toBe('last7');
  expect(dayChoiceOf(presets, '2025-12-01', '')).toBe(CHOSEN_DAYS);
});
