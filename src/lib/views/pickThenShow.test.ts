/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { pickThenShow } from './pickThenShow';

const detailThat = (scrolls: (options: ScrollIntoViewOptions) => void) => ({ scrollIntoView: scrolls }) as unknown as HTMLElement;

describe('pickThenShow', () => {
  test('pickThenShow_WithADetail_ShouldGiveTheIdAndThenScrollOnceItHasChanged', async () => {
    const order: string[] = [];
    let words = 'old';
    const detail = detailThat(({ block }) => order.push(`${block} ${words}`));
    const picked = pickThenShow('check', (id) => {
      order.push(id);
      queueMicrotask(() => (words = 'new'));
    }, () => detail);
    expect(order).toEqual(['check']);
    await picked;
    expect(order).toEqual(['check', 'nearest new']);
  });

  test('pickThenShow_WithADetailThatThePickOpens_ShouldScrollToIt', async () => {
    let detail: HTMLElement | undefined;
    let scrolled = 0;
    await pickThenShow('check', () => (detail = detailThat(() => scrolled++)), () => detail);
    expect(scrolled).toBe(1);
  });

  test('pickThenShow_WithNoDetail_ShouldStillGiveTheId', async () => {
    const ids: string[] = [];
    await pickThenShow('check', (id) => ids.push(id), () => undefined);
    expect(ids).toEqual(['check']);
  });
});
