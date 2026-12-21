export interface PanelCreator {
    id: number | null | undefined;
    name: string;
}
export declare function creatorOf(v: {
    createdBy?: string | null;
    createdById?: number | null;
}): PanelCreator | null;
