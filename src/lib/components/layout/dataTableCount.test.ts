import { describe, expect, test } from 'bun:test';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import DataTable from './DataTable.svelte';

const NOUN = { one: 'customer', many: 'customers' };
const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ code: `C${i}` }));

function countOn(props: Record<string, unknown>): string {
  const { body } = render(DataTable as unknown as Component<Record<string, unknown>>, {
    props: { name: 'customers', title: 'Parties', columns: [{ key: 'code', label: 'Code' }], filter: true, ...props },
  });
  const from = body.slice(body.indexOf('data-testid="dt-customers-count"'));
  const text = from.slice(from.indexOf('>') + 1, from.indexOf('filter-bar__controls')).replace(/<!--.*?-->/g, '');
  return text.replace(/<[^>]*>?/g, '').replace(/\s+/g, ' ').trim();
}

describe('DataTable', () => {
  test('DataTable_WithANoun_ShouldCountItsRowsAtRest', () => {
    expect(countOn({ rows: rows(3), noun: NOUN })).toBe('3 customers');
  });

  test('DataTable_WithoutANoun_ShouldShowNoCountAtRest', () => {
    expect(countOn({ rows: rows(3) })).toBe('');
  });

  test('DataTable_WhenTheServerHoldsMore_ShouldGiveBothNumbers', () => {
    expect(countOn({ rows: rows(3), noun: NOUN, total: 1240 })).toBe('3 of 1,240 customers');
  });

  test('DataTable_WhenItDrawsOnlyTheFirstRows_ShouldGiveBothNumbers', () => {
    expect(countOn({ rows: rows(9), noun: NOUN, maxRows: 5 })).toBe('5 of 9 customers');
  });

  test('DataTable_WhenTheTitleNamesTheRows_ShouldGiveTheNumbersAlone', () => {
    expect(countOn({ rows: rows(3), noun: NOUN, total: 1240, title: 'Customers' })).toBe('3 of 1,240');
  });

  test('DataTable_WhenLoadingOrFailed_ShouldNotCount', () => {
    expect(countOn({ rows: [], noun: NOUN, loading: true })).toBe('');
    expect(countOn({ rows: [], noun: NOUN, loadFailed: true })).toBe('');
  });

  test('DataTable_WithEveryRowShown_ShouldKeepRoomForBothNumbers', () => {
    const { body } = render(DataTable as unknown as Component<Record<string, unknown>>, {
      props: { name: 'customers', title: 'Parties', columns: [{ key: 'code', label: 'Code' }], filter: true, rows: rows(3), noun: NOUN },
    });
    expect(/filter-bar__count--resting[^>]*>([^<]*)</.exec(body)?.[1]).toBe('3 of 3 customers');
  });
});
