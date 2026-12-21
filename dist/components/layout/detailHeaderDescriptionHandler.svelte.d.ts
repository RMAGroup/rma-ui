declare class DetailHeaderDescriptionHandler {
    private openText;
    private overflowText;
    needsToggle: (text: string | undefined) => boolean;
    isOpen: (text: string | undefined) => boolean;
    toggle: (text: string | undefined) => void;
    reportOverflow: (text: string | undefined, overflowing: boolean) => void;
}
export declare const detailHeaderDescriptionHandler: DetailHeaderDescriptionHandler;
export {};
