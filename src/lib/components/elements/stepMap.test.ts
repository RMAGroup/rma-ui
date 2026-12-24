/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import type { Snippet } from 'svelte';
import { render } from 'svelte/server';
import StepMap, { type StepMapColumn, type StepMapRow } from './StepMap.svelte';

type Person = 'asker' | 'checker';
type Step = 'ask' | 'check' | 'ask-again';

const COLUMNS: StepMapColumn<Person>[] = [
  { id: 'asker', label: 'Asker', drawing: 'document' },
  { id: 'checker', label: 'Checker', drawing: 'tick' },
];

const ROWS: StepMapRow<Person, Step>[] = [
  {
    id: 'first',
    label: 'First time',
    // WHY: written out of column order on purpose; the columns decide where each lands.
    cells: { checker: { id: 'check', title: 'Check it', note: 'waiting', state: 'here' }, asker: { id: 'ask', title: 'Ask for it', state: 'done' } },
    result: 'It is there',
    reached: true,
  },
  { id: 'again', label: 'Next time', cells: { asker: { id: 'ask-again', title: 'Ask again' }, checker: { gap: 'already checked' } }, result: 'It is there again' },
];

const draw = (props: { selected?: Step; onpick?: (id: Step) => void; detail?: Snippet } = {}): string =>
  render(StepMap<Person, Step>, { props: { columns: COLUMNS, resultLabel: 'Result', rows: ROWS, ...props } }).body;

// CONTRACT(Svelte): on the server runtime a snippet is a function that pushes markup to the renderer.
const aboutStep = ((renderer: { push: (html: string) => void }) => renderer.push('<p>About this step</p>')) as unknown as Snippet;

const classesOf = (html: string, testid: string): string[] => {
  const tag = html.match(/<[^>]*>/g)!.find((t) => t.includes(`data-testid="${testid}"`))!;
  return tag.match(/class="([^"]*)"/)![1].split(/\s+/);
};

describe('StepMap', () => {
  test('StepMap_WithCellsOutOfColumnOrder_ShouldPlaceEachStepUnderItsOwnPerson', () => {
    const path = draw().split('data-testid="path-first"')[1].split('data-testid="path-again"')[0];
    const words = ['Asker', 'Ask for it', 'Checker', 'Check it', 'waiting', 'It is there'].map((w) => path.indexOf(w));
    expect(words).not.toContain(-1);
    expect(words).toEqual([...words].sort((a, b) => a - b));
  });

  test('StepMap_WithNothingToDoForAPerson_ShouldSayWhyInTheirPlace', () => {
    const path = draw().split('data-testid="path-again"')[1];
    expect(path).toContain('already checked');
    expect(path.match(/data-testid="step-/g)).toHaveLength(1);
  });

  test('StepMap_WithOnpick_ShouldMakeEveryStepAButton', () => {
    const html = draw({ onpick: () => {} });
    expect(html.match(/<button/g)).toHaveLength(3);
    expect(html).not.toContain('step-map__step--picture');
  });

  test('StepMap_WithoutOnpick_ShouldBeAPictureWithNoButton', () => {
    const html = draw({ selected: 'ask' });
    expect(html).not.toContain('<button');
    expect(html.match(/step-map__step--picture/g)).toHaveLength(3);
  });

  test('StepMap_WithStatesAndASelectedStep_ShouldMarkOnlyThose', () => {
    const html = draw({ selected: 'check', onpick: () => {} });
    expect(classesOf(html, 'step-ask')).toContain('step-map__step--done');
    expect(classesOf(html, 'step-check')).toEqual(expect.arrayContaining(['step-map__step--here', 'step-map__step--selected']));
    expect(classesOf(html, 'step-ask-again').filter((c) => c.includes('--'))).toEqual([]);
    expect(html.match(/step-map__step--selected/g)).toHaveLength(1);
  });

  test('StepMap_WithAReachedPath_ShouldMarkOnlyItsResult', () => {
    const html = draw();
    expect(classesOf(html, 'result-first')).toContain('step-map__result--reached');
    expect(classesOf(html, 'result-again')).not.toContain('step-map__result--reached');
  });

  test('StepMap_WithDetail_ShouldDrawItInTheCardUnderThePaths', () => {
    expect(draw()).not.toContain('step-map__detail');
    const html = draw({ detail: aboutStep });
    expect(html.indexOf('About this step')).toBeGreaterThan(html.indexOf('It is there again'));
  });
});

describe('StepMapRow', () => {
  test('StepMapRow_WithAnUnknownOrMissingColumn_ShouldNotTypeCheck', () => {
    const step = { id: 'ask', title: 'Ask for it' } as const;
    // @ts-expect-error a place that is no column
    const unknown: StepMapRow<Person, Step>['cells'] = { asker: step, checker: step, payer: step };
    // @ts-expect-error a column with no place
    const missing: StepMapRow<Person, Step>['cells'] = { asker: step };
    expect([Object.keys(unknown).length, Object.keys(missing).length]).toEqual([3, 1]);
  });
});
