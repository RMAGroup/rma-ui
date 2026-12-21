import { copyOnClick } from './copyOnClick';
/**
 * WHY: one copy rule for the whole grid, so FieldGrid.svelte only renders it. `copyable={false}`
 * switches a grid off, and a link to a record never copies. Where every value copies on click
 * (copyOnClick), every plain value copies and a website link opens, never copies; elsewhere a pair
 * copies only its own `copy` text, or its plain value when the grid says `copyable={true}`.
 */
export function pairCopyText(pair, copyable) {
    // MUST-MATCH(FieldGrid.svelte): the same priority the cell renders by.
    const kind = pair.valueSnippet
        ? 'snippet'
        : pair.externalHref != null && pair.externalHref !== ''
            ? 'external'
            : pair.linkTo
                ? 'record'
                : 'text';
    const everyValue = copyOnClick();
    if (copyable === false || kind === 'record' || (everyValue && kind === 'external'))
        return undefined;
    if (pair.copy !== undefined && pair.copy !== '')
        return pair.copy;
    const plainCopies = everyValue || copyable === true;
    return plainCopies && kind === 'text' && typeof pair.value === 'string' && pair.value !== '' ? pair.value : undefined;
}
