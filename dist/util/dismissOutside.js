export function dismissOutside(node, onDismiss) {
    const onPointerDown = (e) => {
        if (!node.contains(e.target))
            onDismiss();
    };
    const onKeyDown = (e) => {
        if (e.key === 'Escape')
            onDismiss();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return {
        update(next) {
            onDismiss = next;
        },
        destroy() {
            document.removeEventListener('pointerdown', onPointerDown, true);
            document.removeEventListener('keydown', onKeyDown);
        },
    };
}
