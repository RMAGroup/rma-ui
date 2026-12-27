import { overlayRegistry } from './overlayRegistry';
export function handleSlideoutEscape(e, panel) {
    if (e.key !== 'Escape')
        return false;
    if (!panel.show || !overlayRegistry.isTopmostPanel(panel.token))
        return false;
    if (panel.shouldClose && !panel.shouldClose())
        return false;
    e.stopImmediatePropagation();
    panel.close();
    return true;
}
function stopEscapeKeyup(e) {
    if (e.key !== 'Escape')
        return;
    letEscapeThrough();
    e.stopImmediatePropagation();
}
function letEscapeThrough() {
    document.removeEventListener('keyup', stopEscapeKeyup, true);
    window.removeEventListener('blur', letEscapeThrough);
}
/** WHY: a panel closes on the keyup, so an Escape whose keydown closed only an open list must not reach it.
 *  Document's capture phase comes before the panel's own listener on body. A window that loses the focus
 *  never gets that keyup, so the wait ends there and the next Escape works. */
export function keepPanelOpenOnThisEscape() {
    document.addEventListener('keyup', stopEscapeKeyup, true);
    window.addEventListener('blur', letEscapeThrough);
}
