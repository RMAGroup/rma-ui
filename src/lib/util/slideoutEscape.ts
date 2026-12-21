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
