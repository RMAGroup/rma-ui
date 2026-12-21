import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { dismissOutside } from './dismissOutside';

type Listener = (e: unknown) => void;

// WHY: bun test has no DOM: a document that records its listeners, and a node that contains what we say.
let listeners: Map<string, Listener[]>;
const realDocument = globalThis.document;
const inside = {};
const outside = {};
const node = { contains: (t: unknown) => t === inside } as unknown as HTMLElement;
const fire = (type: string, e: unknown) => (listeners.get(type) ?? []).forEach((l) => l(e));

beforeEach(() => {
  listeners = new Map();
  globalThis.document = {
    addEventListener: (type: string, l: Listener) => listeners.set(type, [...(listeners.get(type) ?? []), l]),
    removeEventListener: (type: string, l: Listener) =>
      listeners.set(type, (listeners.get(type) ?? []).filter((x) => x !== l)),
  } as unknown as Document;
});
afterEach(() => {
  globalThis.document = realDocument;
});

describe('dismissOutside', () => {
  test('dismissOutside_WithPressOutsideOrInside_ShouldDismissOnlyForOutside', () => {
    let n = 0;
    dismissOutside(node, () => n++);
    fire('pointerdown', { target: inside });
    expect(n).toBe(0);
    fire('pointerdown', { target: outside });
    expect(n).toBe(1);
  });

  test('dismissOutside_WithEscapeOrAnotherKey_ShouldDismissOnlyForEscape', () => {
    let n = 0;
    dismissOutside(node, () => n++);
    fire('keydown', { key: 'Enter' });
    expect(n).toBe(0);
    fire('keydown', { key: 'Escape' });
    expect(n).toBe(1);
  });

  test('dismissOutside_WhenUpdated_ShouldSwapTheCallback', () => {
    let a = 0;
    let b = 0;
    const action = dismissOutside(node, () => a++);
    action.update(() => b++);
    fire('keydown', { key: 'Escape' });
    expect([a, b]).toEqual([0, 1]);
  });

  test('dismissOutside_WhenDestroyed_ShouldRemoveTheListeners', () => {
    let n = 0;
    const action = dismissOutside(node, () => n++);
    action.destroy();
    fire('pointerdown', { target: outside });
    fire('keydown', { key: 'Escape' });
    expect(n).toBe(0);
  });
});
