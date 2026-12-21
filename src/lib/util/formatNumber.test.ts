/// <reference types="bun" />
import { expect, test } from 'bun:test';
import { formatNumber } from './formatNumber';

test('formatNumber_WithDecimals_ShouldShowExactlyThatManyAfterThePoint', () => {
  expect(formatNumber(1234.5, 2)).toBe('1,234.50');
  expect(formatNumber(-0.004, 2)).toBe('-0.00');
});

test('formatNumber_WithoutDecimals_ShouldGroupAndKeepUpToThree', () => {
  expect(formatNumber(1234.5678)).toBe('1,234.568');
  expect(formatNumber(null)).toBe('');
});
