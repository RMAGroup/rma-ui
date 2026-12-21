/// <reference types="bun" />
import { afterAll, beforeEach, describe, expect, test } from 'bun:test';
import { clickOutside } from './clickOutside';

type Listener = (e: { target: unknown }) => void;
const listeners = new Set<Listener>();
const g = globalThis as { window?: unknown };
const originalWindow = g.window;
g.window = {
  addEventListener: (_type: string, fn: Listener) => void listeners.add(fn),
  removeEventListener: (_type: string, fn: Listener) => void listeners.delete(fn),
};
afterAll(() => {
  if (originalWindow === undefined) delete g.window;
  else g.window = originalWindow;
});

const inside = { id: 'inside' };
const outside = { id: 'outside' };
const node = { contains: (t: unknown) => t === inside } as unknown as HTMLElement;
const click = (target: unknown) => [...listeners].forEach((fn) => fn({ target }));

beforeEach(() => listeners.clear());

describe('clickOutside', () => {
  test('clickOutside_WhenInactive_ShouldAttachNoListener', () => {
    clickOutside(node, { active: false, onoutside: () => {} });
    expect(listeners.size).toBe(0);
  });

  test('clickOutside_WithClickOutsideOrInside_ShouldCallOnoutsideOnlyForOutside', () => {
    let calls = 0;
    clickOutside(node, { active: true, onoutside: () => calls++ });
    click(inside);
    expect(calls).toBe(0);
    click(outside);
    expect(calls).toBe(1);
  });

  test('clickOutside_WhenUpdateTogglesActive_ShouldToggleListenerWithoutDuplicating', () => {
    let calls = 0;
    const onoutside = () => calls++;
    const action = clickOutside(node, { active: false, onoutside });
    action.update({ active: true, onoutside });
    action.update({ active: true, onoutside });
    expect(listeners.size).toBe(1);
    click(outside);
    expect(calls).toBe(1);
    action.update({ active: false, onoutside });
    expect(listeners.size).toBe(0);
    click(outside);
    expect(calls).toBe(1);
  });

  test('clickOutside_WhenUpdateChangesCallback_ShouldSwapItWithoutReattaching', () => {
    const seen: string[] = [];
    const action = clickOutside(node, { active: true, onoutside: () => seen.push('a') });
    action.update({ active: true, onoutside: () => seen.push('b') });
    click(outside);
    expect(seen).toEqual(['b']);
  });

  test('clickOutside_WhenDestroyed_ShouldRemoveListener', () => {
    const action = clickOutside(node, { active: true, onoutside: () => {} });
    expect(listeners.size).toBe(1);
    action.destroy();
    expect(listeners.size).toBe(0);
  });
});
