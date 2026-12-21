// WHY: a plain singleton, not reactive state: nothing renders off which input is registered; the
// global `F` shortcut reads it during a keydown. Only one page is mounted at a time (SvRouter's
// catch-all renders one route), so last registered wins and needs no key per page.
class PageFilterFocus {
    current = null;
    register(node) {
        this.current = node;
        return () => {
            // WHY: a new page's input can register before the old page's cleanup runs.
            if (this.current === node)
                this.current = null;
        };
    }
    focusCurrent = () => {
        if (!this.current)
            return;
        // WHY: shortcutRegistry's overlay gate is the main guard; this also catches a filter hidden for a
        // reason the gate does not know.
        // CONTRACT(Browser): offsetParent is null once an element or an ancestor is display:none or detached.
        if (this.current.offsetParent === null)
            return;
        this.current.focus();
    };
}
export const pageFilterFocus = new PageFilterFocus();
// WHY: not reactive to a later change of `enabled`; a page sets it once at mount and never toggles it.
export function registerPageFilterInput(node, enabled) {
    if (!enabled)
        return {};
    const unregister = pageFilterFocus.register(node);
    return { destroy: unregister };
}
