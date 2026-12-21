import type { MarkKind } from '../util/statusMarks';
/** WHY: more rows are kept, counted and downloaded; a list is never paged. */
export declare const LIST_ROW_CAP = 500;
export declare const ALL_STAGES = "all";
export interface StageDef<Row> {
    /** INVARIANT(listNarrowing.test.ts): never `ALL_STAGES`, which is the All button's value. */
    key: string;
    label: string;
    mark: MarkKind | null;
    matches: (row: Row) => boolean;
    /** WHY: All leaves these rows out (Removed), so while pressed the count is its own number alone;
     *  "2 of 3,893" would not add up. */
    outsideAll?: boolean;
}
export interface TickDef<Row> {
    key: string;
    label: string;
    mark?: MarkKind | null;
    matches: (row: Row) => boolean;
    /**
     * WHY: a tick that depends on something not known at first (Mine needs the signed-in user) returns
     * false until it is, so it is not drawn, counted or narrowing instead of showing "Mine 0" and
     * changing once the user resolves.
     */
    available?: () => boolean;
}
export interface FacetOption {
    value: string;
    label: string;
}
export interface FacetDef<Row> {
    key: string;
    singular: string;
    plural: string;
    /** WHY: replaces the placeholder wholesale ("Any age" for a cumulative list, where "All 3 ages" reads oddly). */
    allLabel?: string;
    /**
     * WHY: labels a chosen value no loaded row carries, so an internal code is shown only when the
     * value IS the label. Without it the label comes from a loaded row, else the value itself.
     */
    labelFor?: (value: string) => string | undefined;
    /** WHY: a row may fall under several options (an age of a year is also over six months) or none. */
    optionsOf: (row: Row) => FacetOption[];
    /** WHY: `count` (default) puts most rows first; `given` keeps the order options first appear in. */
    order?: 'count' | 'given';
    /** WHY: keeps the dropdown drawn with one value or none, so a control that follows another one
     *  (the picked roles) does not come and go. */
    alwaysOffered?: boolean;
}
export interface NarrowingConfig<Row> {
    /** WHY: left out when the server owns the text, so the box narrows nothing locally. */
    searchText?: (row: Row) => string;
    stages?: {
        items: StageDef<Row>[];
        allMatches?: (row: Row) => boolean;
    };
    ticks?: TickDef<Row>[];
    facets?: FacetDef<Row>[];
}
export interface NarrowingState {
    text: string;
    /** WHY: null means All. */
    stage: string | null;
    ticks: Readonly<Record<string, boolean>>;
    /** WHY: null or absent means all. */
    facets: Readonly<Record<string, string | null | undefined>>;
}
export interface StageCount {
    key: string;
    label: string;
    mark: MarkKind | null;
    count: number;
}
export interface TickCount {
    key: string;
    label: string;
    mark: MarkKind | null;
    count: number;
    checked: boolean;
}
export interface FacetView {
    key: string;
    /** WHY: the placeholder is also the "all" row: "All 3 requesters". */
    placeholder: string;
    value: string | null;
    /** WHY: every value the LOADED rows offer stays listed and selectable, at rest when its count is 0. */
    /** WHY: a stage offered as a dropdown keeps the mark the table draws beside its status. */
    items: {
        value: string;
        label: string;
        count: number;
        resting: boolean;
        mark?: MarkKind;
    }[];
    /**
     * WHY: decided from the LOADED rows only (two or more values, or one chosen), never from what is
     * showing, so a keystroke can neither add nor remove a control.
     */
    offered: boolean;
    /** WHY: too many items to scroll, so FilterBar draws a box that narrows them as the person types. */
    typed?: boolean;
}
export interface Analysis<Row> {
    /** WHY: NOT cut to the cap, so counts and Download see every match. */
    matching: Row[];
    allCount: number;
    stages: StageCount[];
    ticks: TickCount[];
    facets: FacetView[];
    /** WHY: ignores what is typed or pressed, because it is the denominator of "12 of 63". */
    baseCount: number;
    /** WHY: ignores what is typed or ticked, because it is the denominator for a stage outside All. */
    stageSizes: Record<string, number>;
}
export declare function normalizeText(text: string): string;
/**
 * WHY: one pass records which dimensions each row fails; a row that fails only dimension D still
 * counts toward D's own numbers.
 */
export declare function analyze<Row>(rows: readonly Row[], config: NarrowingConfig<Row>, state: NarrowingState): Analysis<Row>;
export interface CountFigure {
    text: string;
    singular: boolean;
}
/**
 * WHY: the cap wins over narrowing: "500 of 3,894" when more rows match than the table draws,
 * "12 of 63" when narrower than `base` (the list with nothing narrowed), else "63".
 */
export declare function countFigure(matching: number, base: number, cap?: number): CountFigure;
export interface ListNoun {
    one: string;
    many: string;
}
export declare function countLabel(figure: CountFigure, noun: ListNoun): string;
export declare function downloadLabel(matching: number, cap?: number): string;
