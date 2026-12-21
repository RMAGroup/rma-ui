/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { captionParts } from './stepperCaption';

describe('captionParts', () => {
  test('captionParts_WithDateAndTime_ShouldKeepThemWholeAndLetTheWordsWrap', () => {
    expect(captionParts('2026-10-09')).toEqual([{ text: '2026-10-09', keep: true }]);
    expect(captionParts('11-12 15:18')).toEqual([{ text: '11-12 15:18', keep: true }]);
    expect(captionParts('4 days · since 2026-11-02 20:03 by Ann')).toEqual([
      { text: '4 days · since ', keep: false },
      { text: '2026-11-02 20:03', keep: true },
      { text: ' by Ann', keep: false },
    ]);
  });

  test('captionParts_WithNoDate_ShouldReturnOneWrappingRun', () => {
    expect(captionParts('HARNESS-A — Harness Company A')).toEqual([{ text: 'HARNESS-A — Harness Company A', keep: false }]);
  });
});
