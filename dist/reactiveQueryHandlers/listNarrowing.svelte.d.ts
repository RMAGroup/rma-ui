import { type ListCount } from './listCount';
import { type FacetView, type ListNoun, type NarrowingConfig, type StageCount, type TickCount } from './listNarrowing';
export { ALL_STAGES, LIST_ROW_CAP } from './listNarrowing';
export type { ListNoun, NarrowingConfig } from './listNarrowing';
export declare class ListNarrowing<Row> {
    text: string;
    /** WHY: null means All. */
    stage: string;
    ticked: Record<string, boolean>;
    chosen: Record<string, string>;
    /** WHY: a server-capped list counts from the server's total, not the rows the browser holds. */
    serverTotal: number;
    serverCapped: boolean;
    /** WHY: once text is typed only the rows the browser holds were searched, so they become the
     *  denominator ("11 of 50"). */
    serverTotalAtRestOnly: boolean;
    /** WHY: while the rows are only the newest slice of a larger answer, dropdowns built from them
     *  would not tell the whole story. */
    facetsHidden: boolean;
    readonly noun: ListNoun;
    readonly cap: number;
    /** WHY: counts what the list HAS, not what shows, so a keystroke cannot change the header's shape. */
    readonly facetCount: number;
    readonly tickCount: number;
    private readonly rows;
    private readonly config;
    constructor(rows: () => readonly Row[], config: NarrowingConfig<Row>, noun: ListNoun, cap?: number);
    private analysis;
    /** WHY: NOT cut to the cap: Download exports all of it. */
    matching: Row[];
    /** WHY: the width the figure reserves is taken at rest, so typing does not change it. */
    private restBase;
    total: number;
    /** WHY: a stage outside All (Removed) is measured against its own rows: "1 of 2", not "2 of 3,893". */
    private figureBase;
    private figureMatching;
    count: ListCount;
    countReserve: ListCount;
    figure: import("./listNarrowing").CountFigure;
    countText: string;
    /** WHY: printed apart from the noun, because the figure never shrinks while the noun may be cut
     *  when the row is crowded. */
    figureText: string;
    /** WHY: the widest figure ("102 of 102") is laid out hidden under the real one, so a keystroke
     *  never changes the row's width and the box (the last control) does not move while typing. */
    figureReserve: string;
    nounText: string;
    downloadText: string;
    isNarrowed: boolean;
    base: number;
    emptyMessage: string;
    hasStages: boolean;
    stageOptions: {
        value: string;
        label: string;
        count: number;
        mark: StageCount["mark"];
    }[];
    pressedStage: string;
    tickCounts: TickCount[];
    /** WHY: `offered` comes from the LOADED rows and `facetsHidden` from the server's answer, never from
     *  typing, so a dropdown cannot come and go while a person types or presses a stage. */
    facetViews: FacetView[];
    setStage: (value: string) => void;
    setTick: (key: string, on: boolean) => void;
    setFacet: (key: string, value: string | null) => void;
    /** WHY: a new answer (another window, another search) has other options. */
    clearFacets: () => void;
    clear: () => void;
    /** WHY: null goes back to counting the loaded rows. */
    setServerTotals: (total: number | null, capped: boolean, atRestOnly?: boolean) => void;
}
