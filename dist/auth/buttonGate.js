// WHY: client gating is progressive disclosure only; the server stays authoritative.
export const UNAUTHORIZED_NOTICE = 'You do not have permission to perform this action.';
export const READ_ONLY_NOTICE = 'Read-only preview — changes are disabled';
export function buttonGate(allowed, loaded, behavior = 'hide') {
    if (allowed)
        return { hidden: false, disabled: false, notice: undefined };
    return { hidden: behavior === 'hide', disabled: true, notice: loaded ? UNAUTHORIZED_NOTICE : undefined };
}
