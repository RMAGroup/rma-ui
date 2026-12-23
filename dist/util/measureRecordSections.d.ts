import type { RecordMeasurement } from './recordLayoutFit';
export interface MeasureRecordSectionsParams {
    key: string | null;
    /** WHY: names the data the sections show; a taller page is re-read only when this changed, never for a click that opened something. */
    version?: string;
    /** WHY: the key the layout was decided for, so a save still re-reads when this page settled without measuring. */
    settledKey?: string | null;
    onmeasure: (key: string, measurement: RecordMeasurement) => void;
}
/** WHY: an action, so the DOM reading stays out of the component: it measures when the node mounts and each
 *  time the key changes, after the sections have drawn, and reports the heights in the same task so a layout
 *  swap is never painted. While the node stays mounted (the one-page layout) a change of its height, say a save
 *  that adds rows, is reported for the last key too, but only when the data changed. The node sits directly in the page scroller. */
export declare function measureRecordSections(node: HTMLElement, params: MeasureRecordSectionsParams): {
    update(next: MeasureRecordSectionsParams): void;
    destroy(): void;
};
