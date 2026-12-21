// WHY: an action, not an $effect in the component, so the window listener lives only while the node
// is active and mounted, and a closed popover costs nothing. Its users' triggers stop propagation of
// the opening click, so the listener never sees the click that opens the popover.

export interface ClickOutsideParams {
  active: boolean;
  onoutside: () => void;
}

export function clickOutside(node: HTMLElement, params: ClickOutsideParams) {
  let current = params;
  let attached = false;

  const onWindowClick = (e: MouseEvent) => {
    if (!node.contains(e.target as Node)) current.onoutside();
  };

  function sync() {
    if (current.active === attached) return;
    if (current.active) window.addEventListener('click', onWindowClick);
    else window.removeEventListener('click', onWindowClick);
    attached = current.active;
  }

  sync();

  return {
    update(next: ClickOutsideParams) {
      current = next;
      sync();
    },
    destroy() {
      current = { ...current, active: false };
      sync();
    },
  };
}
