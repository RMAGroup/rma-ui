import { tick } from 'svelte';

/** WHY: a tab is not left flush against the edge, where the strip's shade would cover it. */
export const EDGE_ROOM_PX = 24;

interface Span {
  left: number;
  right: number;
}

/** WHY: how far the strip has to scroll for the item to show whole; 0 when it already does. An item wider than
 *  the strip shows its start. */
export function scrollToShow(strip: Span, item: Span, room: number = EDGE_ROOM_PX): number {
  if (item.left >= strip.left && item.right <= strip.right) return 0;
  const fromStart = item.left - strip.left - room;
  if (item.left < strip.left) return fromStart;
  return Math.min(item.right - strip.right + room, fromStart);
}

/** WHY: an action on a strip of tabs: it moves the strip, never the page (no scrollIntoView), so the selected tab
 *  shows when the strip is drawn, when the selection changes and when the strip is resized. Tabs that change
 *  width (a count arriving) move it too, unless someone has scrolled it by hand since. */
export function keepSelectedInView(node: HTMLElement, params: { activeId: string; links: unknown }) {
  let width = node.clientWidth;
  let activeId = params.activeId;
  let placedAt = node.scrollLeft;

  async function show() {
    await tick();
    const item = node.querySelector<HTMLElement>('.section-links__item--active');
    if (!item) return;
    const by = scrollToShow(node.getBoundingClientRect(), item.getBoundingClientRect());
    if (by !== 0) node.scrollLeft += by;
    placedAt = node.scrollLeft;
  }

  void show();

  const observer =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => {
          if (node.clientWidth === width) return;
          width = node.clientWidth;
          void show();
        });
  observer?.observe(node);

  return {
    update(next: { activeId: string; links: unknown }) {
      const chosen = next.activeId !== activeId;
      activeId = next.activeId;
      if (chosen || node.scrollLeft === placedAt) void show();
    },
    destroy() {
      observer?.disconnect();
    },
  };
}
