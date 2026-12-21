/** WHY: an action keeps the section anchor wrapper render-only while handing its element to SectionNavigation. */

/** WHY: `previous` comes with a null `el` on destroy, so a replacement registered first is not forgotten with it. */
type RegisterFn = (anchorId: string, el: Element | null, previous?: Element) => void;

export function registerFormSection(
  node: HTMLElement,
  register: RegisterFn | undefined,
): { destroy: () => void } {
  const anchorId = node.id;
  if (!register || !anchorId) return { destroy() {} };
  register(anchorId, node);
  return {
    destroy() {
      register(anchorId, null, node);
    },
  };
}
