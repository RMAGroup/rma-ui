export declare function detailTabTitle(kind: string, kindDetail: string | undefined, title: string, appTitle: string): string;
export declare function listTabTitle(listName: string, appTitle: string): string;
export interface DocumentTitleParams {
    title: string;
    /** WHY: a page with no header is never left with a stale title. */
    fallback: string;
}
export declare function documentTitle(_node: HTMLElement, params: DocumentTitleParams): {
    update(next: DocumentTitleParams): void;
    destroy(): void;
};
