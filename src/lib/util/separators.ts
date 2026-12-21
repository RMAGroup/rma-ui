// WHY: a plain space before a separator lets a wrap put it at the start of the next line, where it
// hangs alone; a non-breaking space holds it to the text before, so a wrapped line may end in "·"
// or "—" and never begins with one.

export const NBSP = '\u00A0';

export const DOT_SEPARATOR = `${NBSP}· `;

export const DASH_SEPARATOR = `${NBSP}— `;

export function joinWithDots(parts: readonly string[]): string {
  return parts.join(DOT_SEPARATOR);
}

export function joinWithDash(parts: readonly string[]): string {
  return parts.join(DASH_SEPARATOR);
}

/** WHY: a pasted code must not carry an invisible character into another system. */
export function plainSpaces(text: string): string {
  return text.replace(/\u00A0/g, ' ');
}

/** WHY: an optional part that is empty leaves no double separator behind. */
export function joinPresentWithDots(parts: ReadonlyArray<string | null | undefined>): string {
  return joinWithDots(parts.filter((p): p is string => !!p && p.trim() !== ''));
}
