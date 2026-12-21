export declare const UNAUTHORIZED_NOTICE = "You do not have permission to perform this action.";
export declare const READ_ONLY_NOTICE = "Read-only preview \u2014 changes are disabled";
export interface ButtonGate {
    hidden: boolean;
    disabled: boolean;
    /** WHY: only on a real denial; a still-loading user is never told they lack permission. */
    notice: string | undefined;
}
export declare function buttonGate(allowed: boolean, loaded: boolean, behavior?: 'hide' | 'disable'): ButtonGate;
