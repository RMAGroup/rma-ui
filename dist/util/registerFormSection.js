/** WHY: an action keeps the section anchor wrapper render-only while handing its element to SectionNavigation. */
export function registerFormSection(node, register) {
    const anchorId = node.id;
    if (!register || !anchorId)
        return { destroy() { } };
    register(anchorId, node);
    return {
        destroy() {
            register(anchorId, null, node);
        },
    };
}
