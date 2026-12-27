import { computePosition, flip, shift, offset, size, hide, autoUpdate } from '@floating-ui/dom';
export function floatingPosition(node, params) {
    const { referenceEl, placement, offset: gap, positionedClass, fitViewportHeight, atLeastReferenceWidth, onreferencehidden } = params;
    const middleware = [offset(gap), flip(), shift({ padding: 8 })];
    if (fitViewportHeight) {
        middleware.push(size({
            padding: 8,
            apply({ availableHeight }) {
                node.style.maxHeight = `${Math.max(0, availableHeight)}px`;
            },
        }));
    }
    if (onreferencehidden)
        middleware.push(hide());
    async function update() {
        if (atLeastReferenceWidth)
            node.style.minWidth = `${referenceEl.getBoundingClientRect().width}px`;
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
