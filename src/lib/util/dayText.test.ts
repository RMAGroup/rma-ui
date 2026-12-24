/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { dayRangeProblem, isDay, tidyDay } from './dayText';

describe('isDay', () => {
  test('isDay_WithARealDay_ShouldBeTrue', () => {
    expect(isDay('2028-02-29')).toBe(true);
  });

  test('isDay_WithADayTheMonthLacks_ShouldBeFalse', () => {
    expect(isDay('2026-02-29')).toBe(false);
    expect(isDay('2026-13-01')).toBe(false);
  });

  test('isDay_WithAnotherOrder_ShouldBeFalse', () => {
    expect(isDay('24-12-2026')).toBe(false);
  });
});

describe('tidyDay', () => {
  test('tidyDay_WithSlashesOrShortParts_ShouldWriteTheSameDayInFull', () => {
    expect(tidyDay(' 2026/12/7 ')).toBe('2026-12-07');
    expect(tidyDay('20261207')).toBe('2026-12-07');
  });

  test('tidyDay_WithAnythingElse_ShouldLeaveItAsTyped', () => {
    expect(tidyDay('7/12/2026')).toBe('7/12/2026');
    expect(tidyDay('')).toBe('');
  });
});

describe('dayRangeProblem', () => {
  test('dayRangeProblem_WithOneOrBothEndsOpen_ShouldBeEmpty', () => {
    expect(dayRangeProblem('', '')).toBe('');
    expect(dayRangeProblem('2026-12-01', '')).toBe('');
  });

  test('dayRangeProblem_WithAnUnfinishedDay_ShouldNameTheFormat', () => {
    expect(dayRangeProblem('2026-12', '2026-12-24')).toBe('Use YYYY-MM-DD');
  });

  test('dayRangeProblem_WithFromAfterTo_ShouldSaySo', () => {
    expect(dayRangeProblem('2026-12-24', '2026-12-01')).toBe('From is after To');
  });
});
