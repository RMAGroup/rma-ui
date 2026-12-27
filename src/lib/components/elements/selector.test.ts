/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import Selector from './Selector.svelte';

const inputOf = (props: Record<string, unknown>): string => {
  const { body } = render(Selector as unknown as Component<Record<string, unknown>>, { props: { items: [{ value: 'a', label: 'Air' }], value: 'a', ...props } });
  return /<input[^>]*>/.exec(body)?.[0] ?? '';
};

describe('Selector', () => {
  test('Selector_WithAnId_ShouldLeaveItsNameToTheFieldsLabel', () => {
    expect(inputOf({ id: 'mode' })).not.toContain('aria-label');
  });

  test('Selector_WithoutAName_ShouldBeNamedByItsTestid', () => {
    expect(inputOf({ testid: 'dt-documents-category' })).toContain('name="dt-documents-category"');
  });
});
