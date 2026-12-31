/// <reference types="bun" />
import { expect, test } from 'bun:test';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import SectionLinks from './SectionLinks.svelte';

test('SectionLinks_ForAScreenReader_ShouldNameTheNavigation', () => {
  const { body } = render(SectionLinks as unknown as Component<Record<string, unknown>>, { props: { links: [], activeId: '', onselect: () => {} } });
  expect(body).toContain('aria-label="Sections"');
});
