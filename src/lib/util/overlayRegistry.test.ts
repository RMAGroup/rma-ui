/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { overlayRegistry } from './overlayRegistry';

describe('overlayRegistry', () => {
  test('overlayRegistry_WhenPanelsAreStacked_ShouldMakeTheMostRecentTopmost', () => {
    const outer = Symbol('outer');
    const inner = Symbol('inner');
    const closeOuter = overlayRegistry.openPanel(outer);
    expect(overlayRegistry.isTopmostPanel(outer)).toBe(true);
    const closeInner = overlayRegistry.openPanel(inner);
    expect(overlayRegistry.isTopmostPanel(inner)).toBe(true);
    expect(overlayRegistry.isTopmostPanel(outer)).toBe(false);
    closeInner();
    expect(overlayRegistry.isTopmostPanel(outer)).toBe(true);
    closeOuter();
    expect(overlayRegistry.isTopmostPanel(outer)).toBe(false);
  });

  test('overlayRegistry_WithPanelThatIsNotOpen_ShouldNeverBeTopmost', () => {
    expect(overlayRegistry.isTopmostPanel(Symbol('closed'))).toBe(false);
  });

  test('overlayRegistry_WhenPanelsOpenAndClose_ShouldCountEveryOpenPanel', () => {
    const a = Symbol('a');
    const b = Symbol('b');
    expect(overlayRegistry.isAnyOpen()).toBe(false);
    const closeA = overlayRegistry.openPanel(a);
    const closeB = overlayRegistry.openPanel(b);
    closeA();
    expect(overlayRegistry.isAnyOpen()).toBe(true);
    expect(overlayRegistry.isTopmostPanel(b)).toBe(true);
    closeB();
    expect(overlayRegistry.isAnyOpen()).toBe(false);
  });
});
