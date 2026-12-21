import type { Placement } from '@floating-ui/dom';
import { floatingPosition } from '$lib/util/floatingPosition';

// WHY: an action, not an $effect: Tooltip mounts this node exactly while it shows, so the action's
// mount and destroy are the show/hide lifecycle. `tooltip-content--positioned` fades the box in once
// it is placed, avoiding a (0,0) flash.
export function tooltipPosition(
  node: HTMLElement,
  { referenceEl, placement }: { referenceEl: HTMLElement; placement: Placement },
) {
  return floatingPosition(node, {
    referenceEl,
    placement,
    offset: 6,
    positionedClass: 'tooltip-content--positioned',
  });
}
