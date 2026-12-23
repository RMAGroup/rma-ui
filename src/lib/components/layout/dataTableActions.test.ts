/// <reference types="bun" />
import { expect, test } from 'bun:test';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import DataTable from './DataTable.svelte';

// CONTRACT(Svelte): a compiled server snippet is a function that pushes markup; createRawSnippet
// resolves to the browser build under bun and needs a document.
const openButton = (renderer: { push: (markup: string) => void }) => renderer.push('<button>Open</button>');

function cellsOf(props: Record<string, unknown>, tag: 'td' | 'th'): string[] {
  const { body } = render(DataTable as unknown as Component<Record<string, unknown>>, {
    props: {
      name: 'papers',
      columns: [{ key: 'code', label: 'Code' }, { key: 'kind', label: 'Kind' }],
      rows: [{ code: 'INV-1', kind: 'Invoice' }],
      ...props,
    },
  });
  const text = (cell: string) => cell.replace(/<[^>]*>/g, '').trim();
  return [...body.matchAll(new RegExp(`<${tag}\\b[^>]*>.*?</${tag}>`, 'gs'))].map((m) => text(m[0]));
}

test('DataTable_WithActionsFirst_ShouldDrawThemBeforeTheFirstColumn', () => {
  expect(cellsOf({ actions: openButton, actionsFirst: true }, 'td').slice(0, 3)).toEqual(['Open', 'INV-1', 'Invoice']);
  expect(cellsOf({ actions: openButton, actionsFirst: true }, 'th').slice(0, 3)).toEqual(['', 'Code', 'Kind']);
});

test('DataTable_WithoutActionsFirst_ShouldKeepThemAfterTheLastColumn', () => {
  expect(cellsOf({ actions: openButton }, 'td').slice(0, 3)).toEqual(['INV-1', 'Invoice', 'Open']);
  expect(cellsOf({ actions: openButton }, 'th').slice(0, 3)).toEqual(['Code', 'Kind', '']);
});

test('DataTable_WithActionsFirstAndNoActions_ShouldDrawNoEmptyCell', () => {
  expect(cellsOf({ actionsFirst: true }, 'td').slice(0, 2)).toEqual(['INV-1', 'Invoice']);
});
