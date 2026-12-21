export function dismissOutside(node: HTMLElement, onDismiss: () => void) {
  const onPointerDown = (e: PointerEvent) => {
    if (!node.contains(e.target as Node)) onDismiss();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onDismiss();
  };
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('keydown', onKeyDown);
  return {
    update(next: () => void) {
      onDismiss = next;
    },
    destroy() {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    },
  };
}
