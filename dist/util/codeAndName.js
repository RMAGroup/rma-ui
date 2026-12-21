import { DASH_SEPARATOR } from './separators';
/**
 * WHY: a blank code (purchasing offices have none) yields just the name, with no leading dash. The
 * space before the dash is non-breaking, so a wrapped label never begins its second line with it.
 */
export function codeAndName(code, name) {
    const c = (code ?? '').trim();
    return c ? `${c}${DASH_SEPARATOR}${name}` : name;
}
