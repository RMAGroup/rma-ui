import { tick } from 'svelte';
import type { RecordMeasurement } from '$lib/util/recordLayoutFit';

export interface MeasureRecordSectionsParams {
  key: string | null;
  /** WHY: names the data the sections show; a taller page is re-read only when this changed, never for a click that opened something. */
  version?: string;
  /** WHY: the key the layout was decided for, so a save still re-reads when this page settled without measuring. */
  settledKey?: string | null;
  onmeasure: (key: string, measurement: RecordMeasurement) => void;
}

/** WHY: a section such as the route drawing lays out a frame after its data, so growth is accepted for this many frames. */
const LATE_LAYOUT_FRAMES = 2;

/** WHY: a change of height smaller than this is rounding, not content. */
const GROWTH_EPSILON_PX = 1;

/** WHY: an action, so the DOM reading stays out of the component: it measures when the node mounts and each
 *  time the key changes, after the sections have drawn, and reports the heights in the same task so a layout
 *  swap is never painted. While the node stays mounted (the one-page layout) a change of its height, say a save
 *  that adds rows, is reported for the last key too, but only when the data changed. The node sits directly in the page scroller. */
export function measureRecordSections(node: HTMLElement, params: MeasureRecordSectionsParams) {
  let current = params;
  let last: string | null = null;
  let lastHeight = Number.NaN;
  let lastVersion = params.version;
  let acceptingLateLayout = false;

  function acceptLateLayout() {
    if (typeof requestAnimationFrame === 'undefined') return;
    let frames = LATE_LAYOUT_FRAMES;
    acceptingLateLayout = true;
    const step = () => {
      frames -= 1;
      if (frames > 0) requestAnimationFrame(step);
      else acceptingLateLayout = false;
    };
    requestAnimationFrame(step);
  }

  function read(key: string) {
    const scroller = node.parentElement;
    if (!scroller) return;
    const style = getComputedStyle(scroller);
    // WHY: the scroller's own padding is not room for the sections; counting it left them scrolling with no tabs.
    const available = scroller.clientHeight - (Number.parseFloat(style.paddingTop) || 0) - (Number.parseFloat(style.paddingBottom) || 0);
    lastHeight = node.getBoundingClientRect().height;
    lastVersion = current.version;
    current.onmeasure(key, { contentHeight: lastHeight, availableHeight: available });
  }

  async function measure() {
    const key = current.key;
    if (key === null || key === last) return;
    await tick();
    if (key !== current.key) return;
    last = key;
    read(key);
  }

  async function remeasureData() {
    await tick();
    const key = current.key ?? last ?? current.settledKey ?? null;
    if (key === null) return;
    read(key);
    acceptLateLayout();
  }

  void measure();

  const observer =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => {
          const key = current.key ?? last ?? current.settledKey ?? null;
          const dataChanged = current.version !== lastVersion;
          if (key === null || !(dataChanged || acceptingLateLayout)) return;
          if (Math.abs(node.getBoundingClientRect().height - lastHeight) < GROWTH_EPSILON_PX) return;
          read(key);
          if (dataChanged) acceptLateLayout();
        });
  observer?.observe(node);

  return {
    update(next: MeasureRecordSectionsParams) {
      const changed = next.version !== current.version;
      current = next;
      void measure();
      if (changed) void remeasureData();
    },
    destroy() {
      observer?.disconnect();
    },
  };
}
