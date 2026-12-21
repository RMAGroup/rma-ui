import { describe, expect, test } from 'bun:test';
import { handleSlideoutEscape } from './slideoutEscape';
import { overlayRegistry } from './overlayRegistry';

// CONTRACT(Browser): a keypress reaches every mounted listener in turn and stopImmediatePropagation
// stops the rest. The microtask in between releases the closing panel's token, as SlideoutPanel's
// $effect cleanup does.
function press(panels: Array<{ show: boolean; token: symbol; closed: number; shouldClose?: () => boolean; release?: () => void }>) {
  let stopped = false;
  const e = { key: 'Escape', stopImmediatePropagation: () => void (stopped = true) };
  return (async () => {
    for (const panel of panels) {
      if (stopped) break;
      handleSlideoutEscape(e, {
        show: panel.show,
        token: panel.token,
        shouldClose: panel.shouldClose,
        close: () => {
          panel.closed++;
          queueMicrotask(() => panel.release?.());
        },
      });
      await Promise.resolve();
      await Promise.resolve();
    }
  })();
}

const open = () => {
  const token = Symbol('panel');
  const release = overlayRegistry.openPanel(token);
  return { show: true, token, closed: 0, release };
};

describe('handleSlideoutEscape', () => {
  test('handleSlideoutEscape_WithEscapeInAnyListenerOrder_ShouldCloseOnlyTheTopmostPanel', async () => {
    const submit = open();
    const person = open();
    await press([person, submit]);
    expect([person.closed, submit.closed]).toEqual([1, 0]);
    person.release();
    submit.release();

    const a = open();
    const b = open();
    await press([a, b]);
    expect([a.closed, b.closed]).toEqual([0, 1]);
    a.release();
    b.release();
  });

  test('handleSlideoutEscape_WhenShouldCloseSaysNo_ShouldKeepTheEventForTheNextListener', async () => {
    const lower = open();
    const top = { ...open(), shouldClose: () => false };
    await press([top, lower]);
    expect([top.closed, lower.closed]).toEqual([0, 0]);
    lower.release();
    top.release();
  });

  test('handleSlideoutEscape_WithOtherKeyOrClosedPanel_ShouldDoNothing', () => {
    const p = open();
    let stopped = false;
    const e = { key: 'a', stopImmediatePropagation: () => void (stopped = true) };
    expect(handleSlideoutEscape(e, { show: true, token: p.token, close: () => {} })).toBe(false);
    expect(handleSlideoutEscape({ ...e, key: 'Escape' }, { show: false, token: p.token, close: () => {} })).toBe(false);
    expect(stopped).toBe(false);
    p.release();
  });
});
