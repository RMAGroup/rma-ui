/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { render } from 'svelte/server';
import ActionReasons from './ActionReasons.svelte';

describe('ActionReasons', () => {
  const html = (reasons: string[]) => render(ActionReasons, { props: { reasons } }).body;

  test('ActionReasons_WithTwoReasons_ShouldDrawOneMutedLineEachInThePageText', () => {
    const out = html(['Needs the Shipment Editor role.', 'Only the creator can remove it.']);
    expect(out).toContain('Needs the Shipment Editor role.');
    expect(out).toContain('Only the creator can remove it.');
    expect(out.match(/action-reasons__line/g)).toHaveLength(2);
    expect(out).toContain('tone-muted');
    expect(out).not.toContain('title=');
  });

  test('ActionReasons_WithNoReasons_ShouldDrawNothing', () => {
    expect(html([])).not.toContain('action-reasons');
  });
});
