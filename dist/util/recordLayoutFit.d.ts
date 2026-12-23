export type RecordLayout = 'one-page' | 'tabs';
export interface RecordMeasurement {
    /** WHY: the height all sections take stacked on one page, in the one-page layout. */
    contentHeight: number;
    /** WHY: the height of the page scroller under the pinned overview, in the one-page layout. */
    availableHeight: number;
}
/** WHY: a page that fits by less than this stays as it is, so a one-pixel resize never swaps layouts. */
export declare const FIT_MARGIN_PX = 24;
/** WHY: sections that fit with the margin to spare go on one page; sections taller than the scroller go in
 *  tabs; in between the current layout stays, and a record not decided yet takes the one-page layout it fits. */
export declare function decideRecordLayout(current: RecordLayout | null, measurement: RecordMeasurement): RecordLayout;
/** WHY: one key per (data loaded, window size); a layout is decided once per key. */
export declare const layoutKeyOf: (signature: string, width: number, height: number) => string;
