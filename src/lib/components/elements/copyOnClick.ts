import { rmaUi } from '$lib/rmaUi';

// WHY: the owner's decision B: in ship-client every value copies on click (CopyValue), so no copy
// icon sits beside it; vp-client keeps the icon (Copyable). This one setting is where the two apps differ.
export function copyOnClick(): boolean {
  return rmaUi().display.copyOnClick;
}
