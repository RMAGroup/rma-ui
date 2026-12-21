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
