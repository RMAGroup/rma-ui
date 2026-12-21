export const COPIED_FLASH_MS = 1200;
/** WHY: a link or button inside the value does its own job, and a person selecting part of it wants the selection. */
export function shouldCopyOnClick(target, selection) {
    if (selection.trim() !== '')
        return false;
    const el = target;
    return !el?.closest?.('a, button, input, select, textarea');
}
