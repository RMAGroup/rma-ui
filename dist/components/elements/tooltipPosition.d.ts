import type { Placement } from '@floating-ui/dom';
export declare function tooltipPosition(node: HTMLElement, { referenceEl, placement }: {
    referenceEl: HTMLElement;
    placement: Placement;
}): {
    destroy(): void;
};
