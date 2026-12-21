/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { focusFirstGap } from './focusFirstGap';

// WHY: a control is visible when bigger than 1px, like the clipped file input.
interface Stub {
  name: string;
  visible?: boolean;
  file?: boolean;
}

function control(stub: Stub, log: string[]) {
  const { name, visible = true, file = false } = stub;
  return {
    matches: (sel: string) => file && sel === 'input[type=file]',
    getBoundingClientRect: () => ({ width: visible ? 120 : 1, height: visible ? 32 : 1 }),
    focus: (opts: unknown) => log.push(`focus ${name} ${JSON.stringify(opts)}`),
    scrollIntoView: (opts: unknown) => log.push(`scroll ${name} ${JSON.stringify(opts)}`),
  } as unknown as HTMLElement;
}

function section(marked: Stub[], any: Stub[], log: string[], asked: string[] = []) {
  return {
    querySelectorAll: (sel: string) => {
      asked.push(sel);
      return (sel.includes('.field--required') ? marked : any).map((s) => control(s, log));
    },
  } as unknown as Element;
}

describe('focusFirstGap', () => {
  test('focusFirstGap_WithMarkedField_ShouldFocusItWithoutScrolling', () => {
    const log: string[] = [];
    const target = focusFirstGap(section([{ name: 'marked' }], [{ name: 'any' }], log));
    expect(target).not.toBeNull();
    expect(log).toEqual(['focus marked {"preventScroll":true}']);
  });

  test('focusFirstGap_WithBothMarkers_ShouldPickTheFirstInDomOrder', () => {
    const asked: string[] = [];
    focusFirstGap(section([], [], [], asked));
    expect(asked[0]).toContain('.field--required');
    expect(asked[0]).toContain('.field--error');
  });

  test('focusFirstGap_WithNoMarkedField_ShouldFocusTheFirstEnabledControl', () => {
    const log: string[] = [];
    expect(focusFirstGap(section([], [{ name: 'first' }, { name: 'second' }], log))).not.toBeNull();
    expect(log[0]).toBe('focus first {"preventScroll":true}');
  });

  test('focusFirstGap_WithHiddenMarkedControl_ShouldFocusTheFirstVisibleOne', () => {
    const log: string[] = [];
    focusFirstGap(section([{ name: 'hidden', visible: false }, { name: 'shown' }], [], log));
    expect(log.filter((l) => l.startsWith('focus'))).toEqual(['focus shown {"preventScroll":true}']);
  });

  test('focusFirstGap_WithVisuallyHiddenFileInput_ShouldNeverTargetIt', () => {
    const log: string[] = [];
    const target = focusFirstGap(section([{ name: 'file', file: true }, { name: 'button' }], [], log));
    expect(target).not.toBeNull();
    expect(log[0]).toBe('focus button {"preventScroll":true}');
  });

  test('focusFirstGap_WhenAllMarkedControlsAreHidden_ShouldFocusAVisibleControl', () => {
    const log: string[] = [];
    focusFirstGap(section([{ name: 'hidden', visible: false }], [{ name: 'fallback' }], log));
    expect(log[0]).toBe('focus fallback {"preventScroll":true}');
  });

  test('focusFirstGap_WithNoVisibleTarget_ShouldReturnNullAndTouchNothing', () => {
    const log: string[] = [];
    const target = focusFirstGap(
      section([{ name: 'a', visible: false }], [{ name: 'b', visible: false }, { name: 'c', file: true }], log),
    );
    expect(target).toBeNull();
    expect(log).toEqual([]);
  });

  test('focusFirstGap_WithNoSection_ShouldDoNothing', () => {
    expect(focusFirstGap(null)).toBeNull();
    expect(focusFirstGap(undefined)).toBeNull();
  });
});
