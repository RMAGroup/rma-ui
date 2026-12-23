/// <reference types="bun" />
// Seam under test: when a record page's layout is decided. It is measured once sections have all loaded, again
// when the window size changes, and never swapped by a measurement made for an older key.
import { expect, test } from 'bun:test';
import { FIT_MARGIN_PX } from '$lib/util/recordLayoutFit';
import { RecordLayoutOrchestrator } from './recordLayout.svelte';

let kinds = 0;
const layoutOf = (signature: () => string | null) => {
  const layout = new RecordLayoutOrchestrator(`test-${kinds++}`, signature);
  layout.setWindow(1200, 800);
  return layout;
};

test('recordLayoutOrchestrator_WhenASectionIsStillLoading_ShouldAskForNoMeasurement', () => {
  const layout = layoutOf(() => null);
  expect(layout.pendingKey).toBeNull();
  expect(layout.showTabs).toBe(true);
});

test('recordLayoutOrchestrator_WhenEverySectionHasLoaded_ShouldAskForOneMeasurement', () => {
  const layout = layoutOf(() => 'loaded');
  expect(layout.pendingKey).not.toBeNull();
  expect(layout.showAllSections).toBe(true);
});

test('recordLayoutOrchestrator_AfterAMeasurementThatFits_ShouldShowOnePageAndStopAsking', () => {
  const layout = layoutOf(() => 'loaded');
  layout.report(layout.pendingKey!, { contentHeight: 300, availableHeight: 600 });
  expect(layout.layout).toBe('one-page');
  expect(layout.pendingKey).toBeNull();
  expect(layout.settled).toBe(true);
});

test('recordLayoutOrchestrator_AfterAMeasurementThatDoesNotFit_ShouldShowTabs', () => {
  const layout = layoutOf(() => 'loaded');
  layout.report(layout.pendingKey!, { contentHeight: 900, availableHeight: 600 });
  expect(layout.showTabs).toBe(true);
  expect(layout.settled).toBe(true);
});

test('recordLayoutOrchestrator_WhenTheWindowGetsShorterOnOnePage_ShouldMeasureTheMountedSectionsAgain', () => {
  const layout = layoutOf(() => 'loaded');
  layout.report(layout.pendingKey!, { contentHeight: 500, availableHeight: 600 + FIT_MARGIN_PX });
  layout.setWindow(1200, 500);
  expect(layout.showAllSections).toBe(true);
  expect(layout.pendingKey).not.toBeNull();
  layout.report(layout.pendingKey!, { contentHeight: 500, availableHeight: 300 });
  expect(layout.showTabs).toBe(true);
});

test('recordLayoutOrchestrator_WhenTheWindowGetsTallerOnTabs_ShouldMeasureTheSectionsDrawnOnOnePage', () => {
  const layout = layoutOf(() => 'loaded');
  layout.report(layout.pendingKey!, { contentHeight: 900, availableHeight: 600 });
  layout.setWindow(1200, 1200);
  expect(layout.pendingKey).not.toBeNull();
  layout.report(layout.pendingKey!, { contentHeight: 900, availableHeight: 1000 });
  expect(layout.layout).toBe('one-page');
});

test('recordLayoutOrchestrator_WhenTheWidthChangesOnTabs_ShouldMeasureAgainAsTheSectionsReflow', () => {
  const layout = layoutOf(() => 'loaded');
  layout.report(layout.pendingKey!, { contentHeight: 900, availableHeight: 600 });
  layout.setWindow(700, 800);
  expect(layout.pendingKey).not.toBeNull();
});

test('recordLayoutOrchestrator_WhenAScrollWasClaimedForALanding_ShouldNotClaimItAgainUntilForgotten', () => {
  const layout = layoutOf(() => 'loaded');
  expect(layout.claimScroll('7|documents')).toBe(true);
  expect(layout.claimScroll('7|documents')).toBe(false);
  layout.forgetScroll();
  expect(layout.claimScroll('7|documents')).toBe(true);
});

test('recordLayoutOrchestrator_WhenTheWindowChangesOnTabsAndStaysShort_ShouldKeepTabsWithoutMeasuring', () => {
  const layout = layoutOf(() => 'loaded');
  layout.report(layout.pendingKey!, { contentHeight: 900, availableHeight: 600 });
  layout.setWindow(1200, 720);
  expect(layout.showAllSections).toBe(false);
  expect(layout.settled).toBe(true);
});

test('recordLayoutOrchestrator_WhenAnOlderKeyIsReported_ShouldIgnoreIt', () => {
  const layout = layoutOf(() => 'loaded');
  const old = layout.pendingKey!;
  layout.setWindow(1200, 500);
  layout.report(old, { contentHeight: 100, availableHeight: 600 });
  expect(layout.layout).toBe('tabs');
  expect(layout.pendingKey).not.toBeNull();
});

test('recordLayoutOrchestrator_ForTheNextRecordOfTheSameKind_ShouldStartInTheLastChosenLayout', () => {
  const first = new RecordLayoutOrchestrator('remembered', () => 'loaded');
  first.setWindow(1200, 800);
  first.report(first.pendingKey!, { contentHeight: 100, availableHeight: 600 });
  expect(new RecordLayoutOrchestrator('remembered', () => null).layout).toBe('one-page');
});
