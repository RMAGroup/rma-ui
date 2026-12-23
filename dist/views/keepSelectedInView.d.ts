/** WHY: a tab is not left flush against the edge, where the strip's shade would cover it. */
export declare const EDGE_ROOM_PX = 24;
interface Span {
    left: number;
    right: number;
}
/** WHY: how far the strip has to scroll for the item to show whole; 0 when it already does. An item wider than
 *  the strip shows its start. */
export declare function scrollToShow(strip: Span, item: Span, room?: number): number;
/** WHY: an action on a strip of tabs: it moves the strip, never the page (no scrollIntoView), so the selected tab
 *  shows when the strip is drawn, when the selection changes and when the strip is resized. Tabs that change
 *  width (a count arriving) move it too, unless someone has scrolled it by hand since. */
export declare function keepSelectedInView(node: HTMLElement, params: {
    activeId: string;
    links: unknown;
}): {
    update(next: {
        activeId: string;
        links: unknown;
    }): void;
    destroy(): void;
};
export {};
