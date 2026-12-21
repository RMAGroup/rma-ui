// WHY: client gating is progressive disclosure only; the server stays authoritative.

export const UNAUTHORIZED_NOTICE = 'You do not have permission to perform this action.';

export const READ_ONLY_NOTICE = 'Read-only preview — changes are disabled';

export interface ButtonGate {
  hidden: boolean;
  disabled: boolean;
  /** WHY: only on a real denial; a still-loading user is never told they lack permission. */
  notice: string | undefined;
}

export function buttonGate(allowed: boolean, loaded: boolean, behavior: 'hide' | 'disable' = 'hide'): ButtonGate {
  if (allowed) return { hidden: false, disabled: false, notice: undefined };
  return { hidden: behavior === 'hide', disabled: true, notice: loaded ? UNAUTHORIZED_NOTICE : undefined };
}
