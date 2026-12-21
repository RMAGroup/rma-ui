// WHY: a counter, not a boolean, so a nested slideout's close never clears the outer panel's open
// state; SlideoutPanel.svelte pairs each increment() with one cleanup decrement().
// WHY: `count` must stay non-reactive: SlideoutPanel's $effect writes it, and as $state that effect
// would depend on its own write and re-run itself. It is read once, imperatively, during a keydown.
class OverlayRegistry {
    count = 0;
    increment = () => {
        this.count += 1;
    };
    // WHY: floored at 0, so a mismatched extra decrement can never mask a later, legitimate open.
    decrement = () => {
        this.count = Math.max(0, this.count - 1);
    };
    isAnyOpen = () => this.count > 0;
    // WHY: Escape closes only the topmost panel, so a panel opened over another leaves the one underneath
    // open. A separate stack from `count`, because Selector counts itself there but handles its own Escape.
    panels = [];
    openPanel = (token) => {
        this.increment();
        this.panels.push(token);
        return () => {
            this.decrement();
            this.panels = this.panels.filter((t) => t !== token);
        };
    };
    isTopmostPanel = (token) => this.panels[this.panels.length - 1] === token;
}
export const overlayRegistry = new OverlayRegistry();
