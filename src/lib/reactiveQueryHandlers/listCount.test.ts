import { describe, expect, test } from 'bun:test';
import { countNumbers, widestCount } from './listCount';

describe('countNumbers', () => {
  test('countNumbers_WhenMoreMatchThanTheListDraws_ShouldGiveTheCapOfTheMatches', () => {
    expect(countNumbers(3894, 5000, 500)).toEqual({ shown: 500, total: 3894 });
  });

  test('countNumbers_WhenNarrowedUnderTheCap_ShouldGiveTheMatchesOfTheWholeList', () => {
    expect(countNumbers(12, 63, 500)).toEqual({ shown: 12, total: 63 });
  });

  test('countNumbers_WithEveryRowShown_ShouldGiveOneNumber', () => {
    expect(countNumbers(63, 63, 500)).toEqual({ shown: 63, total: 63 });
  });
});

test('widestCount_WithMoreRowsThanTheCap_ShouldBeTheCapOfAllRows', () => {
  expect(widestCount(3894, 500)).toEqual({ shown: 500, total: 3894, noun: undefined });
  expect(widestCount(63, 500)).toEqual({ shown: 63, total: 63, noun: undefined });
});
