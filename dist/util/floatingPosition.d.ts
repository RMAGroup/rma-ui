import { type Placement } from '@floating-ui/dom';
export interface FloatingPositionParams {
    referenceEl: HTMLElement;
    placement: Placement;
    offset: number;
    positionedClass: string;
    /** WHY: the box's class sets `overflow-y: auto`, so a capped list scrolls inside instead of running off the screen. */
    fitViewportHeight?: boolean;
    /** WHY: a list of choices is as wide as its longest row, and never narrower than the box that opens it. */
    atLeastReferenceWidth?: boolean;
    /** WHY: a box must never float over the toolbar or the app header after its trigger has scrolled away. */
    onreferencehidden?: () => void;
}
export declare function floatingPosition(node: HTMLElement, params: FloatingPositionParams): {
    destroy(): void;
};
