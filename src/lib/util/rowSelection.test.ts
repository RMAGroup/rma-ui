import { describe, expect, test } from 'bun:test';
import { RowSelection } from './rowSelection.svelte';

describe('RowSelection', () => {
  test('RowSelection_WithRowsTickedAndUnticked_ShouldCountWhatIsTicked', () => {
    const s = new RowSelection();
    s.toggle(1, true);
    s.toggle(2, true);
    s.toggle(1, false);
    expect(s.ids).toEqual([2]);
    expect(s.count).toBe(1);
  });

  test('RowSelection_WithEveryRowTicked_ShouldSayAllAndClearToNone', () => {
    const s = new RowSelection();
    s.setAll([1, 2, 3], true);
    expect(s.allOf([1, 2, 3])).toBe(true);
    s.clear();
    expect(s.count).toBe(0);
  });

  test('RowSelection_AfterRowsAreGone_ShouldKeepOnlyTheRowsStillThere', () => {
    const s = new RowSelection();
    s.setAll([1, 2, 3], true);
    s.keepOnly([2, 3, 4]);
    expect(s.ids).toEqual([2, 3]);
  });
});
