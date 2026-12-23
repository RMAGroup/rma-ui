/// <reference types="bun" />
// Seam under test: the one-page or tabs choice for a record page, from the measured height of all its
// sections against the height the page scroller has.
import { expect, test } from 'bun:test';
import { decideRecordLayout, FIT_MARGIN_PX, layoutKeyOf } from './recordLayoutFit';

test('decideRecordLayout_WhenSectionsFitWithMarginToSpare_ShouldChooseOnePage', () => {
  expect(decideRecordLayout('tabs', { contentHeight: 400, availableHeight: 600 })).toBe('one-page');
});

test('decideRecordLayout_WhenSectionsAreTallerThanTheScroller_ShouldChooseTabs', () => {
  expect(decideRecordLayout('one-page', { contentHeight: 601, availableHeight: 600 })).toBe('tabs');
});

test('decideRecordLayout_AfterWindowShrinksBelowContent_ShouldSwitchToTabs', () => {
  const content = 500;
  const tall = decideRecordLayout(null, { contentHeight: content, availableHeight: 700 });
  const short = decideRecordLayout(tall, { contentHeight: content, availableHeight: 450 });
  expect([tall, short]).toEqual(['one-page', 'tabs']);
});

test('decideRecordLayout_AfterWindowGrowsPastContent_ShouldSwitchBackToOnePage', () => {
  expect(decideRecordLayout('tabs', { contentHeight: 500, availableHeight: 700 })).toBe('one-page');
});

test('decideRecordLayout_WithinMarginOfTheEdgeWhileOnePage_ShouldStayOnePage', () => {
  const available = 600;
  expect(decideRecordLayout('one-page', { contentHeight: available - FIT_MARGIN_PX + 1, availableHeight: available })).toBe('one-page');
});

test('decideRecordLayout_WithinMarginOfTheEdgeWhileTabs_ShouldStayTabs', () => {
  const available = 600;
  expect(decideRecordLayout('tabs', { contentHeight: available - FIT_MARGIN_PX + 1, availableHeight: available })).toBe('tabs');
});

test('decideRecordLayout_WithinMarginOfTheEdgeBeforeAnyChoice_ShouldChooseOnePageBecauseItFits', () => {
  expect(decideRecordLayout(null, { contentHeight: 590, availableHeight: 600 })).toBe('one-page');
});

test('decideRecordLayout_WithNoRoomMeasured_ShouldKeepTheCurrentLayout', () => {
  expect(decideRecordLayout('one-page', { contentHeight: 300, availableHeight: 0 })).toBe('one-page');
  expect(decideRecordLayout(null, { contentHeight: 300, availableHeight: 0 })).toBe('tabs');
});

test('layoutKeyOf_ForDifferentWindowHeights_ShouldDiffer', () => {
  expect(layoutKeyOf('a', 1000, 700)).not.toBe(layoutKeyOf('a', 1000, 701));
  expect(layoutKeyOf('a', 1000, 700)).toBe(layoutKeyOf('a', 1000, 700));
});
