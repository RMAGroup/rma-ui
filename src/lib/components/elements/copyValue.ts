export const COPIED_FLASH_MS = 1200;

/** WHY: a link or button inside the value does its own job, and a person selecting part of it wants the selection. */
export function shouldCopyOnClick(target: EventTarget | null, selection: string): boolean {
  if (selection.trim() !== '') return false;
  const el = target as { closest?: (s: string) => unknown } | null;
  return !el?.closest?.('a, button, input, select, textarea');
}
