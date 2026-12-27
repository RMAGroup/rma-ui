import { overlayRegistry } from '$lib/util/overlayRegistry';

// CONTRACT(Browser): on a real keypress microtasks run between listeners, and a closing panel releases
// its overlayRegistry token in a microtask. So the topmost open panel claims the Escape
// (stopImmediatePropagation); otherwise the panel underneath would see itself topmost a moment later
// and close on the same keypress.

export interface EscapeEvent {
  key: string;
  stopImmediatePropagation: () => void;
}

export interface EscapePanel {
  show: boolean;
  token: symbol;
  /** WHY: Escape has a local meaning inside some panels (clearing a filter). */
  shouldClose?: () => boolean;
  close: () => void;
}

export function handleSlideoutEscape(e: EscapeEvent, panel: EscapePanel): boolean {
  if (e.key !== 'Escape') return false;
  if (!panel.show || !overlayRegistry.isTopmostPanel(panel.token)) return false;
  if (panel.shouldClose && !panel.shouldClose()) return false;
  e.stopImmediatePropagation();
  panel.close();
  return true;
}

function stopEscapeKeyup(e: Event): void {
  if ((e as KeyboardEvent).key !== 'Escape') return;
  letEscapeThrough();
  e.stopImmediatePropagation();
}

function letEscapeThrough(): void {
  document.removeEventListener('keyup', stopEscapeKeyup, true);
  window.removeEventListener('blur', letEscapeThrough);
}

/** WHY: a panel closes on the keyup, so an Escape whose keydown closed only an open list must not reach it.
 *  Document's capture phase comes before the panel's own listener on body. A window that loses the focus
 *  never gets that keyup, so the wait ends there and the next Escape works. */
export function keepPanelOpenOnThisEscape(): void {
  document.addEventListener('keyup', stopEscapeKeyup, true);
  window.addEventListener('blur', letEscapeThrough);
}
