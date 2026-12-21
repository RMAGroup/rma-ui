declare class OverlayRegistry {
    private count;
    increment: () => void;
    decrement: () => void;
    isAnyOpen: () => boolean;
    private panels;
    openPanel: (token: symbol) => (() => void);
    isTopmostPanel: (token: symbol) => boolean;
}
export declare const overlayRegistry: OverlayRegistry;
export {};
