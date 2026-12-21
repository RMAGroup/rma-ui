/**
 * WHY: a blank code (purchasing offices have none) yields just the name, with no leading dash. The
 * space before the dash is non-breaking, so a wrapped label never begins its second line with it.
 */
export declare function codeAndName(code: string | null | undefined, name: string): string;
