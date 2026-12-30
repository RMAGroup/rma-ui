/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import DataTable from './DataTable.svelte';

const before = globalThis.localStorage;
afterEach(() => {
  globalThis.localStorage = before;
});

const sortedHeads = (): string[] => {
  const { body } = render(DataTable as unknown as Component<Record<string, unknown>>, {
    props: {
      name: 'documents',
      columns: [{ key: 'created', label: 'Created' }, { key: 'date', label: 'Date', sortable: false }, { key: 'number', label: 'Number' }],
      rows: [{ created: '1', date: '2', number: '3' }],
      defaultSort: { key: 'created', direction: 'desc' },
    },
  });
  return [...body.matchAll(/<th aria-sort="(ascending|descending)".*?<\/th>/gs)].map(([head, direction]) => `${head.replace(/<[^>]*>/g, ' ').match(/\w+/)?.[0]} ${direction}`);
};

test('DataTable_WithARememberedSortItNoLongerOffers_ShouldUseItsDefaultSort', () => {
  const heads = ['date', 'gone', 'number'].map((key) => {
    globalThis.localStorage = { getItem: (name: string) => (name.startsWith('dt-sort:') ? JSON.stringify({ key, direction: 'asc' }) : null), setItem: () => {}, removeItem: () => {} } as unknown as Storage;
    return sortedHeads();
  });

  expect(heads).toEqual([['Created descending'], ['Created descending'], ['Number ascending']]);
});
