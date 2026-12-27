import { afterEach, describe, expect, test } from 'bun:test';
import { keepPanelOpenOnThisEscape, handleSlideoutEscape } from './slideoutEscape';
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

describe('keepPanelOpenOnThisEscape', () => {
  const before = { document: globalThis.document, window: globalThis.window };
  afterEach(() => void Object.assign(globalThis, before));

  function pressing() {
    const [page, view] = [new EventTarget(), new EventTarget()];
    Object.assign(globalThis, { document: page, window: view });
    let reached = 0;
    keepPanelOpenOnThisEscape();
    page.addEventListener('keyup', () => reached++);
    const keyup = (key: string) => {
      page.dispatchEvent(Object.assign(new Event('keyup'), { key }));
      return reached;
    };
    return { keyup, view };
  }

  test('keepPanelOpenOnThisEscape_WithTwoEscapes_ShouldHoldBackTheFirstOnly', () => {
    const { keyup } = pressing();
    expect(keyup('a')).toBe(1);
    expect(keyup('Escape')).toBe(1);
    expect(keyup('Escape')).toBe(2);
  });

  test('keepPanelOpenOnThisEscape_WhenTheWindowLosesTheFocus_ShouldLetTheNextEscapeThrough', () => {
    const { keyup, view } = pressing();
    view.dispatchEvent(new Event('blur'));
    expect(keyup('Escape')).toBe(1);
  });
});
