/// <reference types="bun" />
import { afterEach, describe, expect, test } from 'bun:test';
import { motionDuration, prefersReducedMotion, readDurationToken, scrollBehavior, slideDuration } from './motion';

const g = globalThis as unknown as Record<string, unknown>;
const original = { window: g.window, document: g.document, getComputedStyle: g.getComputedStyle };

function fakePage(tokenValue: string, reduce: boolean) {
  g.window = { matchMedia: (q: string) => ({ matches: reduce && q === '(prefers-reduced-motion: reduce)' }) };
  g.document = { documentElement: {} };
  g.getComputedStyle = () => ({ getPropertyValue: () => tokenValue });
}

// WHY: remove the globals that were absent rather than setting them undefined.
afterEach(() => {
  for (const key of Object.keys(original) as (keyof typeof original)[]) {
    if (original[key] === undefined) delete g[key];
    else g[key] = original[key];
  }
});

describe('readDurationToken', () => {
  test('readDurationToken_WithPlainTimeInMsOrSeconds_ShouldReadItAsMs', () => {
    for (const [value, ms] of [
      ['300ms', 300],
      ['0.3s', 300],
      ['.3s', 300],
      ['0ms', 0],
      [' 300ms ', 300],
    ] as const) {
      fakePage(value, false);
      expect(readDurationToken('--duration-slide', 999), value).toBe(ms);
    }
  });

  test('readDurationToken_WithEmptyToken_ShouldFallBack', () => {
    fakePage('', false);
    expect(readDurationToken('--duration-slide', 123)).toBe(123);
  });

  test('readDurationToken_WithValueThatIsNotAPlainTime_ShouldFallBack', () => {
    fakePage('calc(100ms * 2)', false);
    expect(readDurationToken('--duration-slide', 123)).toBe(123);
  });
});

test('motionDuration_WhenSystemAsksForReducedMotion_ShouldBeZeroAndScrollInstantly', () => {
  fakePage('300ms', true);
  expect(motionDuration('--duration-slide', 300)).toBe(0);
  expect(slideDuration()).toBe(0);
  expect(scrollBehavior()).toBe('auto');
});

test('motionDuration_WhenReducedMotionIsOff_ShouldReadTheTokenAndScrollSmoothly', () => {
  fakePage('300ms', false);
  expect(motionDuration('--duration-slide', 1)).toBe(300);
  expect(scrollBehavior()).toBe('smooth');
});

test('prefersReducedMotion_WithNoMatchMedia_ShouldReturnFalse', () => {
  g.window = {};
  expect(prefersReducedMotion()).toBe(false);
});
