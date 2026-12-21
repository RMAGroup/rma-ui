import { describe, expect, test } from 'bun:test';
import { shouldCopyOnClick } from './copyValue';

const at = (inside: string | null) => ({ closest: (s: string) => (inside && s.includes(inside) ? {} : null) });

describe('shouldCopyOnClick', () => {
  test('shouldCopyOnClick_WithAPlainValueAndNoSelection_ShouldCopy', () => {
    expect(shouldCopyOnClick(at(null) as never, '')).toBe(true);
  });

  test('shouldCopyOnClick_WithAClickOnALinkOrButtonInside_ShouldLeaveItToThem', () => {
    expect(shouldCopyOnClick(at('a') as never, '')).toBe(false);
    expect(shouldCopyOnClick(at('button') as never, '')).toBe(false);
  });

  test('shouldCopyOnClick_WithTextSelected_ShouldKeepTheSelection', () => {
    expect(shouldCopyOnClick(at(null) as never, 'Thai')).toBe(false);
  });
});
