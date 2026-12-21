/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { FINISHED_ROW_CLASS, finishedRowAttrs } from './dataTableRowAttrs';
import { isSettledMark } from '$lib/util/statusMarks';

// WHY: a row is finished when its status mark's word is soft (done, off); everything still moving,
// and every flag, reads first.

describe('finishedRowAttrs', () => {
  test('finishedRowAttrs_WithFinishedOrUnfinishedRow_ShouldCarryTheFinishedClassOnlyWhenFinished', () => {
    expect(finishedRowAttrs(true)).toEqual({ class: FINISHED_ROW_CLASS });
    expect(finishedRowAttrs(false)).toEqual({});
    expect(FINISHED_ROW_CLASS).toBe('dt-row--finished');
  });
});

describe('isSettledMark', () => {
  test('isSettledMark_WithEachMark_ShouldSettleOnlyDoneAndOff', () => {
    expect(isSettledMark('done')).toBe(true);
    expect(isSettledMark('off')).toBe(true);
    expect(isSettledMark('draft')).toBe(false);
    expect(isSettledMark('pending')).toBe(false);
    expect(isSettledMark('changes')).toBe(false);
    expect(isSettledMark('flag')).toBe(false);
  });

  test('isSettledMark_WithNoMark_ShouldNotBeSettled', () => {
    expect(isSettledMark(null)).toBe(false);
    expect(isSettledMark(undefined)).toBe(false);
  });
});
