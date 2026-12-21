// MUST-MATCH(FormField.svelte): an unmet field is marked `.field--required` and an errored one
// `.field--error`. A section with no marked field falls back to its first enabled control.
// WHY: a hidden control (display:none, the visually-hidden file input) cannot show a focus ring, so
// it is skipped.

const CONTROL = ':is(input:not([type=hidden]), textarea, select, button):not([disabled])';

const MARKED = ['.field--required', '.field--error'].map((marker) => `${marker} ${CONTROL}`).join(', ');

/** WHY: the visually-hidden file input is clipped to 1px. */
function isVisible(el: HTMLElement): boolean {
  if (el.matches('input[type=file]')) return false;
  const box = el.getBoundingClientRect();
  return box.width > 1 && box.height > 1;
}

function firstVisible(section: Element, selector: string): HTMLElement | null {
  for (const el of Array.from(section.querySelectorAll<HTMLElement>(selector))) {
    if (isVisible(el)) return el;
  }
  return null;
}

export function findFirstGap(section: Element | null | undefined): HTMLElement | null {
  if (!section) return null;
  return firstVisible(section, MARKED) ?? firstVisible(section, CONTROL);
}

export function focusFirstGap(section: Element | null | undefined): HTMLElement | null {
  const target = findFirstGap(section);
  target?.focus({ preventScroll: true });
  return target ?? null;
}
