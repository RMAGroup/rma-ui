/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { render } from 'svelte/server';
import DateInput from './DateInput.svelte';

describe('DateInput', () => {
  const html = (props: { max?: string }) => render(DateInput, { props: { value: '', ...props } }).body;

  test('DateInput_WithoutALastDay_ShouldStopTheYearAtFourDigits', () => {
    expect(html({})).toContain('max="9999-12-31"');
    expect(html({ max: undefined })).toContain('max="9999-12-31"');
  });

  test('DateInput_WithALastDay_ShouldKeepIt', () => {
    expect(html({ max: '2026-12-31' })).toContain('max="2026-12-31"');
  });
});
