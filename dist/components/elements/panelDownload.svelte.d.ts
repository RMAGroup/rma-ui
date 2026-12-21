export interface TableDownload {
    download: () => void;
    readonly canDownload: boolean;
    readonly title: string;
}
export declare class PanelDownload {
    /** WHY: raw, so the offer stays the object the table holds and its getters stay live. */
    table: TableDownload;
    /** WHY: the first table offered keeps the icon; the returned function takes the offer back. */
    offer: (table: TableDownload) => (() => void);
}
export declare const providePanelDownload: () => PanelDownload;
export declare const panelDownloadAround: () => PanelDownload | undefined;
