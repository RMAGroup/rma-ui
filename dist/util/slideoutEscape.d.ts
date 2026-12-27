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
export declare function handleSlideoutEscape(e: EscapeEvent, panel: EscapePanel): boolean;
/** WHY: a panel closes on the keyup, so an Escape whose keydown closed only an open list must not reach it.
 *  Document's capture phase comes before the panel's own listener on body. A window that loses the focus
 *  never gets that keyup, so the wait ends there and the next Escape works. */
export declare function keepPanelOpenOnThisEscape(): void;
