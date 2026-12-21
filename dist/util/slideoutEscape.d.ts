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
