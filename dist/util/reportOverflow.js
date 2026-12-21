// CONTRACT(Browser): a line-clamped, overflow-hidden element reports a scrollHeight taller than its
// clientHeight once its text runs past the clamp; the one-pixel slack absorbs sub-pixel rounding.
// A ResizeObserver re-measures on every size change, so a width with no clamp reports false.
export function reportOverflow(node, report) {
    let current = report;
    const measure = () => current(node.scrollHeight > node.clientHeight + 1);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(node);
    measure();
    return {
        update(next) {
            current = next;
            measure();
        },
        destroy() {
            observer?.disconnect();
        },
    };
}
