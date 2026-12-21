/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { formatServerDate, typedDay, typedDayAndTime } from './formatDate';

// WHY: local Dates, so the assertions hold in any time zone.
const local = (y: number, mo: number, d: number, h = 20, mi = 3) => new Date(y, mo - 1, d, h, mi, 9).toISOString();
const NOW = new Date(2026, 10, 3, 12, 0, 0);

describe('formatServerDate', () => {
  test('formatServerDate_WithFullFormats_ShouldKeepTheYear', () => {
    expect(formatServerDate(local(2026, 11, 2), 'yyyy-mm-dd hh:mm')).toBe('2026-11-02 20:03');
    expect(formatServerDate(local(2026, 11, 2), 'yyyy-mm-dd')).toBe('2026-11-02');
    expect(formatServerDate(local(2026, 11, 2), 'hh:mm')).toBe('20:03');
  });

  test('formatServerDate_WithNullOrUnreadableValue_ShouldReturnEmptyString', () => {
    expect(formatServerDate(null, 'compact', NOW)).toBe('');
    expect(formatServerDate('not a date', 'compact', NOW)).toBe('');
  });
});

describe('formatServerDate', () => {
  test('formatServerDate_WithCompactFormatThisYear_ShouldShowMonthDayAndTimeOnly', () => {
    expect(formatServerDate(local(2026, 11, 2), 'compact', NOW)).toBe('11-02 20:03');
    expect(formatServerDate(local(2026, 1, 1, 0, 5), 'compact', NOW)).toBe('01-01 00:05');
  });

  test('formatServerDate_WithCompactFormatEarlierYear_ShouldShowTheYearAndDropTheTime', () => {
    expect(formatServerDate(local(2024, 11, 2), 'compact', NOW)).toBe('2024-11-02');
    expect(formatServerDate(local(2013, 12, 14, 13, 51), 'compact', NOW)).toBe('2013-12-14');
    expect(formatServerDate(local(2025, 11, 2), 'compact', NOW)).not.toBe(formatServerDate(local(2026, 11, 2), 'compact', NOW));
  });

  test('formatServerDate_WithCompactFormatLaterYear_ShouldShowTheYear', () => {
    expect(formatServerDate(local(2027, 3, 4), 'compact', NOW)).toBe('2027-03-04');
  });

  test('formatServerDate_WithCompactFormatNearYearEnd_ShouldJudgeTheYearInLocalTime', () => {
    expect(formatServerDate(local(2025, 12, 31, 23, 30), 'compact', NOW)).toBe('2025-12-31');
  });

  test('formatServerDate_WithCompactFormatAndNoNow_ShouldMeasureFromThePresent', () => {
    const today = new Date();
    const iso = new Date(today.getFullYear(), 0, 2, 8, 30).toISOString();
    expect(formatServerDate(iso, 'compact')).toBe('01-02 08:30');
  });
});

describe('typedDay', () => {
  test('typedDay_WithAnOffsetThatWouldMoveTheDay_ShouldKeepTheDayAsTyped', () => {
    expect(typedDay('2026-12-01T00:00:00.000Z')).toBe('2026-12-01');
    expect(typedDay('2026-12-01T00:00:00.000+07:00')).toBe('2026-12-01');
  });

  test('typedDay_WithNullOrUnreadableValue_ShouldReturnEmptyString', () => {
    expect(typedDay(null)).toBe('');
    expect(typedDay('soon')).toBe('');
  });
});

describe('typedDayAndTime', () => {
  test('typedDayAndTime_WithMidnight_ShouldShowTheDayAlone', () => {
    expect(typedDayAndTime('2026-11-25T00:00:00.000Z')).toBe('2026-11-25');
  });

  test('typedDayAndTime_WithATypedTime_ShouldShowItUnmoved', () => {
    expect(typedDayAndTime('2026-11-25T16:00:00.000Z')).toBe('2026-11-25 16:00');
    expect(typedDayAndTime(null)).toBe('');
  });
});
