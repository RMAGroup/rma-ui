/// <reference types="bun" />
import { expect, test } from 'bun:test';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import DataTable from './DataTable.svelte';

const cellOf = (count: number, href: string | null): string =>
  render(DataTable as unknown as Component<Record<string, unknown>>, {
    props: { name: 'categories', columns: [{ key: 'count', label: 'Documents', numeric: true, link: () => href }], rows: [{ count }] },
  }).body.match(/<td\b[^>]*>.*?<\/td>/s)?.[0] ?? '';

test('DataTable_WithALinkedCount_ShouldSeparateItsThousands', () => {
  expect(cellOf(4569, '/documents')).toMatch(/<a class="link" href="\/documents">.*4,569.*<\/a>/s);
});

test('DataTable_WithACountThatHasNoLink_ShouldSeparateItsThousandsToo', () => {
  expect(cellOf(4569, null)).toContain('4,569');
  expect(cellOf(4569, null)).not.toContain('<a ');
});
