/// <reference types="bun" />
// Seam under test: the action that reports how tall the stacked sections are. A key that is replaced while the
// sections are still drawing is never reported; only the newest key is.
import { expect, test } from 'bun:test';
import { measureRecordSections } from './measureRecordSections';

const scroller = { clientHeight: 600 };
const node = { parentElement: scroller, getBoundingClientRect: () => ({ height: 320 }) } as unknown as HTMLElement;

const g = globalThis as { getComputedStyle?: unknown };
g.getComputedStyle = () => ({ paddingTop: '0px' });

test('measureRecordSections_WhenMounted_ShouldReportTheHeightsForItsKey', async () => {
  const reported: [string, unknown][] = [];
  measureRecordSections(node, { key: 'a', onmeasure: (key, m) => reported.push([key, m]) });
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(reported).toEqual([['a', { contentHeight: 320, availableHeight: 600 }]]);
});

test('measureRecordSections_WhenTheScrollerIsPadded_ShouldNotCountThePaddingAsRoom', async () => {
  const plain = g.getComputedStyle;
  g.getComputedStyle = () => ({ paddingTop: '4px', paddingBottom: '39px' });
  const reported: number[] = [];
  measureRecordSections(node, { key: 'a', onmeasure: (_key, m) => void reported.push(m.availableHeight) });
  await new Promise((resolve) => setTimeout(resolve, 0));
  g.getComputedStyle = plain;
  expect(reported).toEqual([557]);
});

test('measureRecordSections_WhenTheKeyChangesBeforeTheSectionsHaveDrawn_ShouldReportOnlyTheNewestKey', async () => {
  const reported: string[] = [];
  const onmeasure = (key: string) => void reported.push(key);
  const action = measureRecordSections(node, { key: 'old', onmeasure });
  action.update({ key: 'new', onmeasure });
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(reported).toEqual(['new']);
});

test('measureRecordSections_WhenTheKeyIsNull_ShouldReportNothing', async () => {
  const reported: string[] = [];
  measureRecordSections(node, { key: null, onmeasure: (key) => void reported.push(key) });
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(reported).toEqual([]);
});

class FakeObserver {
  static last: FakeObserver | null = null;
  constructor(readonly callback: () => void) {
    FakeObserver.last = this;
  }
  observe() {}
  disconnect() {}
}

const growingNode = () => {
  const box = { height: 320 };
  const grown = { parentElement: scroller, getBoundingClientRect: () => ({ height: box.height }) } as unknown as HTMLElement;
  return { box, grown };
};

test('measureRecordSections_WhenTheHeightGrowsWithTheSameDataVersion_ShouldNotReportAgain', async () => {
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = FakeObserver;
  const { box, grown } = growingNode();
  const reported: string[] = [];
  measureRecordSections(grown, { key: 'a', version: 'v1', onmeasure: (key) => void reported.push(key) });
  await new Promise((resolve) => setTimeout(resolve, 0));
  box.height = 700;
  FakeObserver.last!.callback();
  expect(reported).toEqual(['a']);
});

test('measureRecordSections_WhenTheDataVersionChangesAndTheHeightGrows_ShouldReportTheLastKeyAgain', async () => {
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = FakeObserver;
  const { box, grown } = growingNode();
  const reported: [string, number][] = [];
  const onmeasure = (key: string, m: { contentHeight: number }) => void reported.push([key, m.contentHeight]);
  const action = measureRecordSections(grown, { key: 'a', version: 'v1', onmeasure });
  await new Promise((resolve) => setTimeout(resolve, 0));
  box.height = 700;
  action.update({ key: null, version: 'v2', onmeasure });
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(reported).toEqual([['a', 320], ['a', 700]]);
});

test('measureRecordSections_WhenTheLayoutWasSettledWithoutMeasuring_ShouldReReadForTheSettledKeyAfterASave', async () => {
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = FakeObserver;
  const { box, grown } = growingNode();
  const reported: string[] = [];
  const onmeasure = (key: string) => void reported.push(key);
  const action = measureRecordSections(grown, { key: null, version: 'v1', settledKey: 'k', onmeasure });
  await new Promise((resolve) => setTimeout(resolve, 0));
  box.height = 700;
  action.update({ key: null, version: 'v2', settledKey: 'k', onmeasure });
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(reported).toEqual(['k']);
});

test('measureRecordSections_WhenTheRouteLaysOutAFrameAfterTheData_ShouldReportThatGrowthThenIgnoreLaterGrowth', async () => {
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = FakeObserver;
  const frames: (() => void)[] = [];
  (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame = (fn: () => void) => void frames.push(fn);
  const runFrame = () => frames.shift()?.();
  const { box, grown } = growingNode();
  const heights: number[] = [];
  const onmeasure = (_key: string, m: { contentHeight: number }) => void heights.push(m.contentHeight);
  const action = measureRecordSections(grown, { key: 'a', version: 'v1', onmeasure });
  await new Promise((resolve) => setTimeout(resolve, 0));
  action.update({ key: null, version: 'v2', onmeasure });
  await new Promise((resolve) => setTimeout(resolve, 0));
  box.height = 500;
  FakeObserver.last!.callback();
  runFrame();
  box.height = 600;
  FakeObserver.last!.callback();
  runFrame();
  runFrame();
  box.height = 900;
  FakeObserver.last!.callback();
  delete (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame;
  expect(heights).toEqual([320, 320, 500, 600]);
});
