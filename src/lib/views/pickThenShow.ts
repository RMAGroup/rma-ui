import { tick } from 'svelte';
import { scrollBehavior } from '$lib/util/motion';

/** WHY: on a phone the detail of what is picked is below the fold, so a pick that only changed it would seem to do
 *  nothing. It scrolls once the detail has changed, because its new height decides how far; the room it keeps
 *  above it is the detail's own `scroll-margin-top`. */
export async function pickThenShow<Id>(id: Id, onpick: (id: Id) => void, detail: () => HTMLElement | undefined): Promise<void> {
  onpick(id);
  await tick();
  detail()?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
}
