/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { DASH_SEPARATOR, DOT_SEPARATOR, NBSP, joinPresentWithDots, joinWithDash, joinWithDots, plainSpaces } from './separators';

test('DotSeparator_WithDotAndDashSeparators_ShouldUseNonBreakingSpaceBeforeAndNormalSpaceAfter', () => {
  expect(NBSP).toBe('\u00A0');
  expect(DOT_SEPARATOR).toBe('\u00A0· ');
  expect(DASH_SEPARATOR).toBe('\u00A0— ');
  expect(DOT_SEPARATOR.startsWith(NBSP)).toBe(true);
  expect(DOT_SEPARATOR.endsWith(' ')).toBe(true);
});

test('joinWithDots_WithParts_ShouldKeepEachDotWithThePartBefore', () => {
  expect(joinWithDots(['Vendor', 'Organization', 'Thai name'])).toBe('Vendor\u00A0· Organization\u00A0· Thai name');
  expect(joinWithDots(['Vendor'])).toBe('Vendor');
  expect(joinWithDots([])).toBe('');
});

test('joinWithDots_WithParts_ShouldLeaveNoPlainSpaceBeforeADot', () => {
  expect(joinWithDots(['a', 'b', 'c'])).not.toMatch(/ ·/);
});

describe('joinWithDash', () => {
  test('joinWithDash_WithParts_ShouldKeepEachDashWithThePartBefore', () => {
    expect(joinWithDash(['ME', 'RMA Group'])).toBe('ME\u00A0— RMA Group');
    expect(joinWithDash(['ME'])).toBe('ME');
    expect(joinWithDash(['a', 'b', 'c'])).not.toMatch(/ —/);
  });
});

describe('plainSpaces', () => {
  test('plainSpaces_WithNonBreakingSpaces_ShouldMakeThemPlainAndTouchNothingElse', () => {
    expect(plainSpaces('ME\u00A0— RMA Group')).toBe('ME — RMA Group');
    expect(plainSpaces(joinWithDots(['a', 'b']))).toBe('a · b');
    expect(plainSpaces('no special spaces')).toBe('no special spaces');
    expect(plainSpaces('tab\tand\nnewline')).toBe('tab\tand\nnewline');
  });
});

test('joinPresentWithDots_WithEmptyParts_ShouldLeaveNoDoubleDot', () => {
  expect(joinPresentWithDots(['Seal 9', '', null, '40HC'])).toBe(`Seal 9${DOT_SEPARATOR}40HC`);
  expect(joinPresentWithDots([undefined, ' '])).toBe('');
});
