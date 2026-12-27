/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import DataTable from './DataTable.svelte';
import type { SubmitFilterView } from '$lib/views/tableFilterView';

const nothing = () => {};

const submitFilter = (over: Partial<SubmitFilterView> = {}): SubmitFilterView => ({
  types: [{ value: 'recent', label: 'Recent' }, { value: 'customer', label: 'Customer' }],
  type: 'customer',
  choice: { control: 'list', label: 'Customer', items: [{ value: 'a', label: 'Made-up Motors' }] },
  value: 'a',
  days: { from: '2026-12-01', to: '' },
  problem: '',
  setType: nothing,
  setValue: nothing,
  setDays: nothing,
  submit: nothing,
  ...over,
});

function barOf(submit: SubmitFilterView | undefined, isNarrowed = true): string {
  const list = {
    text: '', count: { shown: 2, total: 9, noun: { one: 'paper', many: 'papers' } }, isNarrowed, countReserve: null, facetViews: [], canDownload: true,
    downloadTitle: 'Download', downloadError: '', emptyMessage: undefined, setFacet: nothing, clear: nothing,
    rows: [], ready: true, loading: false, useSort: nothing, sortBy: nothing, downloadAll: nothing, submitFilter: submit,
  };
  return render(DataTable as unknown as Component<Record<string, unknown>>, {
    props: { name: 'papers', title: 'Papers', columns: [{ key: 'code', label: 'Code' }], rows: [], list, filter: true },
  }).body;
}

const placesOf = (body: string, testids: string[]) => testids.map((id) => body.indexOf(`data-testid="${id}"`));
const submitButton = (body: string) => /<button[^>]*data-testid="dt-papers-submit"[^>]*>/.exec(body)?.[0] ?? '';

describe('SubmitFilterBar', () => {
  test('SubmitFilterBar_WithAType_ShouldDrawTheControlsInOrder', () => {
    const places = placesOf(barOf(submitFilter()), [
      'dt-papers-type', 'dt-papers-value', 'dt-papers-from', 'dt-papers-to', 'dt-papers-submit', 'dt-papers-text',
      'dt-papers-count', 'dt-papers-reset', 'dt-papers-download',
    ]);
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((a, b) => a - b));
  });

  test('SubmitFilterBar_WithAProblem_ShouldShowItInsteadOfTheCountAndTurnSubmitOff', () => {
    const body = barOf(submitFilter({ problem: 'From is after To' }));
    expect(body).toContain('From is after To');
    expect(body).not.toContain('data-testid="dt-papers-count"><span class="list-count"');
    expect(submitButton(body)).toContain('disabled');
  });

  test('SubmitFilterBar_WhenTheTitleNamesTheRows_ShouldNotRepeatThemInTheCount', () => {
    expect(barOf(submitFilter())).not.toContain(' papers');
  });

  test('SubmitFilterBar_WithNothingToReset_ShouldDrawNoReset', () => {
    expect(placesOf(barOf(submitFilter(), false), ['dt-papers-reset'])).toEqual([-1]);
  });

  test('SubmitFilterBar_WithoutDays_ShouldDrawNoDayBoxes', () => {
    expect(placesOf(barOf(submitFilter({ days: null })), ['dt-papers-from'])).toEqual([-1]);
  });

  test('SubmitFilterBar_WhenTheListDoesNotAskForIt_ShouldLeaveTheOtherBar', () => {
    const body = barOf(undefined);
    expect(submitButton(body)).toBe('');
    expect(body).toContain('filter-bar__controls');
  });
});
