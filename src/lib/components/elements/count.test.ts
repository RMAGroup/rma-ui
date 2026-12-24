import { describe, expect, test } from 'bun:test';
import { render } from 'svelte/server';
import Count from './Count.svelte';

const markup = (props: { value: number; total?: number; noun?: string; plural?: string }): string => render(Count, { props }).body.replace(/<!--.*?-->/g, '');
const textOf = (body: string): string => body.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const numbersIn = (body: string): string[] => [...body.matchAll(/metric-inline--accent[^>]*>([^<]*)</g)].map((m) => m[1]);

describe('Count', () => {
  test('Count_WithFewerThanTheTotal_ShouldMakeBothNumbersStandOut', () => {
    const body = markup({ value: 1000, total: 55484, noun: 'shipment' });
    expect(textOf(body)).toBe('1,000 of 55,484 shipments');
    expect(numbersIn(body)).toEqual(['1,000', '55,484']);
  });

  test('Count_WithEveryRowShown_ShouldGiveOneNumber', () => {
    expect(textOf(markup({ value: 268, total: 268, noun: 'customer' }))).toBe('268 customers');
  });

  test('Count_WithOneRow_ShouldUseTheSingular', () => {
    expect(textOf(markup({ value: 1, total: 1, noun: 'category', plural: 'categories' }))).toBe('1 category');
    expect(textOf(markup({ value: 0, total: 0, noun: 'category', plural: 'categories' }))).toBe('0 categories');
  });

  test('Count_WithoutANoun_ShouldGiveTheNumbersAlone', () => {
    expect(textOf(markup({ value: 3, total: 12 }))).toBe('3 of 12');
  });
});
