import { describe, expect, test } from 'bun:test';
import { countNumbers, widestCount, nounBeside } from './listCount';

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

describe('nounBeside', () => {
  const noun = { one: 'document', many: 'documents' };

  test('nounBeside_WhenTheTitleNamesTheRows_ShouldLeaveTheNounOut', () => {
    expect(nounBeside('Documents', noun)).toBeUndefined();
    expect(nounBeside('Master Data › Trade Lanes', { one: 'trade lane', many: 'trade lanes' })).toBeUndefined();
  });

  test('nounBeside_WithAnotherTitleOrNone_ShouldKeepTheNoun', () => {
    expect(nounBeside('Schedule', { one: 'leg', many: 'legs' })?.many).toBe('legs');
    expect(nounBeside('Certificates', noun)).toBe(noun);
    expect(nounBeside(undefined, noun)).toBe(noun);
  });
});
