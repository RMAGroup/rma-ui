/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { MARKS, STATUS_BADGE_TONE, STATUS_KINDS, type MarkKind } from './statusMarks';
import { activeStatusDisplay } from './activeStatusDisplay';

test('Marks_WithFiveStatusesAndOneFlag_ShouldGiveEachItsOwnShape', () => {
  expect([...STATUS_KINDS]).toEqual(['draft', 'pending', 'changes', 'done', 'off']);
  const kinds = Object.keys(MARKS) as MarkKind[];
  expect(kinds.sort()).toEqual(['changes', 'done', 'draft', 'flag', 'off', 'pending']);
  const shapes = kinds.map((k) => MARKS[k].shape);
  expect(new Set(shapes).size).toBe(kinds.length);
  expect(MARKS.draft.shape).toBe('ring');
  expect(MARKS.pending.shape).toBe('half');
  expect(MARKS.changes.shape).toBe('dot');
  expect(MARKS.done.shape).toBe('tick');
  expect(MARKS.off.shape).toBe('dash');
  expect(MARKS.flag.shape).toBe('diamond');
});

test('Marks_WithFlagMark_ShouldNeverBeAStatusWhileTheOthersAre', () => {
  expect(MARKS.flag.isStatus).toBe(false);
  for (const k of STATUS_KINDS) expect(MARKS[k].isStatus).toBe(true);
  expect((STATUS_KINDS as readonly string[]).includes('flag')).toBe(false);
});

test('Marks_WithMovingOrSettledStatus_ShouldMakeTheWordStrongOrSoft', () => {
  expect(MARKS.draft.word).toBe('strong');
  expect(MARKS.pending.word).toBe('strong');
  expect(MARKS.changes.word).toBe('strong');
  expect(MARKS.done.word).toBe('soft');
  expect(MARKS.off.word).toBe('soft');
});

test('StatusBadgeTone_WithEveryMark_ShouldHaveATone', () => {
  for (const kind of Object.keys(MARKS) as MarkKind[]) expect(STATUS_BADGE_TONE[kind]).toBeDefined();
});

test('StatusBadgeTone_WithPendingDoneOrChanges_ShouldFollowMeaning', () => {
  expect(STATUS_BADGE_TONE.pending).toBe('waiting');
  expect(STATUS_BADGE_TONE.done).toBe('done');
  expect(STATUS_BADGE_TONE.changes).toBe('attention');
});

test('StatusBadgeTone_WithDraftOrOff_ShouldStayNeutral', () => {
  expect(STATUS_BADGE_TONE.draft).toBe('tag');
  expect(STATUS_BADGE_TONE.off).toBe('tag');
});

describe('activeStatusDisplay', () => {
  test('activeStatusDisplay_WithEachFlag_ShouldReturnAMarkOnTheList', () => {
    for (const v of [true, false, null, undefined]) {
      expect(Object.keys(MARKS)).toContain(activeStatusDisplay(v).mark);
    }
  });
});
