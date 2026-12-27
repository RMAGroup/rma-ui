import { computePosition, flip, shift, offset, size, hide, autoUpdate, type Middleware, type Placement } from '@floating-ui/dom';

// WHY: the FIXED strategy lets the box escape every overflow-clipped or stacking-context ancestor
// (a sticky table cell, a scroll region, a slideout). The box is mounted exactly while shown, so the
// action's mount and destroy are the show/hide lifecycle. `positionedClass` is added once the first
// position resolves, so a box hidden by CSS does not flash at (0, 0).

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

export function floatingPosition(node: HTMLElement, params: FloatingPositionParams) {
  const { referenceEl, placement, offset: gap, positionedClass, fitViewportHeight, atLeastReferenceWidth, onreferencehidden } = params;

  const middleware: Middleware[] = [offset(gap), flip(), shift({ padding: 8 })];
  if (fitViewportHeight) {
    middleware.push(
      size({
        padding: 8,
        apply({ availableHeight }) {
          node.style.maxHeight = `${Math.max(0, availableHeight)}px`;
        },
      }),
    );
  }
  if (onreferencehidden) middleware.push(hide());

  async function update() {
    if (atLeastReferenceWidth) node.style.minWidth = `${referenceEl.getBoundingClientRect().width}px`;
    const { x, y, middlewareData } = await computePosition(referenceEl, node, {
      placement,
      strategy: 'fixed',
      middleware,
    });
    if (middlewareData.hide?.referenceHidden) {
      onreferencehidden?.();
      return;
    }
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    node.classList.add(positionedClass);
  }

  void update();
  const cleanupAutoUpdate = autoUpdate(referenceEl, node, update);

  return {
    destroy() {
      cleanupAutoUpdate();
    },
  };
}
