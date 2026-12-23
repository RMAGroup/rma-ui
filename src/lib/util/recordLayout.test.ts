/// <reference types="bun" />
// Seam under test: when a record page's layout is decided. It is measured once sections have all loaded, again
// when the window size changes, and never swapped by a measurement made for an older key.
import { expect, test } from 'bun:test';
import { FIT_MARGIN_PX } from '$lib/util/recordLayoutFit';
import { RecordTabs } from '$lib/util/recordTabs.svelte';
import { RecordLayoutOrchestrator } from './recordLayout.svelte';
import { Cell } from './recordLayout.test.cell.svelte';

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

const followed = (record: Cell<string | null>, busy: () => boolean = () => false) => {
  const layout = new RecordLayoutOrchestrator(`test-${kinds++}`, () => record.value, { busy });
  layout.setWindow(1200, 800);
  return layout;
};

test('recordLayoutOrchestrator_WhenTheWindowChangedHeightWhileTheReaderWasAway_ShouldStillDrawTheRecord', () => {
  const record = new Cell<string | null>('1');
  const layout = followed(record);
  layout.report(layout.pendingKey!, { contentHeight: 900, availableHeight: 600 });
  record.value = null;
  layout.setWindow(1200, 700);
  expect(layout.showTabs || layout.showAllSections).toBe(true);
  record.value = '1';
  expect(layout.showAllSections).toBe(true);
  layout.report(layout.pendingKey!, { contentHeight: 900, availableHeight: 500 });
  expect(layout.showTabs).toBe(true);
});

test('recordLayoutOrchestrator_WhenNothingCanBeMeasured_ShouldStillDrawOneOfTheTwo', () => {
  const record = new Cell<string | null>(null);
  const layout = followed(record);
  expect(layout.showTabs || layout.showAllSections).toBe(true);
});

test('recordLayoutOrchestrator_WhenTheContentOutgrowsThePageWhileSomethingIsOpen_ShouldKeepOnePage', () => {
  const record = new Cell<string | null>('1');
  let open = false;
  const layout = followed(record, () => open);
  layout.report(layout.pendingKey!, { contentHeight: 300, availableHeight: 600 });
  open = true;
  layout.setWindow(1200, 500);
  layout.report(layout.pendingKey!, { contentHeight: 900, availableHeight: 300 });
  expect(layout.layout).toBe('one-page');
  open = false;
  layout.setWindow(1200, 450);
  layout.report(layout.pendingKey!, { contentHeight: 900, availableHeight: 250 });
  expect(layout.layout).toBe('tabs');
});

test('recordLayoutOrchestrator_WhenAnotherRecordDoesNotFitWhileSomethingIsOpen_ShouldStillShowItInTabs', () => {
  const record = new Cell<string | null>('1');
  const layout = followed(record, () => true);
  layout.report(layout.pendingKey!, { contentHeight: 300, availableHeight: 600 });
  record.value = '2';
  layout.report(layout.pendingKey!, { contentHeight: 900, availableHeight: 600 });
  expect(layout.layout).toBe('tabs');
});

test('recordLayoutOrchestrator_WhenTheContentShrinksWhileSomethingIsOpenInATab_ShouldKeepTabsAndStillOpenTheTabOfAHash', () => {
  const record = new Cell<string | null>('1');
  const asked = new Cell<'notes' | 'documents' | null>(null);
  let open = false;
  const tabs = new RecordTabs<'notes' | 'documents'>(`held-${kinds++}`, () => ['notes', 'documents'], () => asked.value, false);
  const layout = followed(record, () => open);
  layout.report(layout.pendingKey!, { contentHeight: 900, availableHeight: 600 });
  open = true;
  layout.setWindow(1000, 800);
  layout.report(layout.pendingKey!, { contentHeight: 100, availableHeight: 600 });
  expect(layout.showTabs).toBe(true);
  asked.value = 'documents';
  expect(tabs.active).toBe('documents');
  expect(layout.showTabs).toBe(true);
  open = false;
  layout.setWindow(900, 800);
  layout.report(layout.pendingKey!, { contentHeight: 100, availableHeight: 600 });
  expect(layout.layout).toBe('one-page');
});
