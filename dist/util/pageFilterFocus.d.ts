declare class PageFilterFocus {
    private current;
    register(node: HTMLInputElement): () => void;
    focusCurrent: () => void;
}
export declare const pageFilterFocus: PageFilterFocus;
export declare function registerPageFilterInput(node: HTMLInputElement, enabled: boolean | undefined): {
    destroy?: undefined;
} | {
    destroy: () => void;
};
export {};
