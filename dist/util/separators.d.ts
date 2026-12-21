export declare const NBSP = "\u00A0";
export declare const DOT_SEPARATOR = "\u00A0\u00B7 ";
export declare const DASH_SEPARATOR = "\u00A0\u2014 ";
export declare function joinWithDots(parts: readonly string[]): string;
export declare function joinWithDash(parts: readonly string[]): string;
/** WHY: a pasted code must not carry an invisible character into another system. */
export declare function plainSpaces(text: string): string;
/** WHY: an optional part that is empty leaves no double separator behind. */
export declare function joinPresentWithDots(parts: ReadonlyArray<string | null | undefined>): string;
