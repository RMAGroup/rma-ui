/** WHY: the cap wins over narrowing: 500 of 3,894 when more rows match than the list draws, 12 of 63
 *  when fewer match than `base` (the list with nothing narrowed), else the one number twice. */
export function countNumbers(matching, base, cap) {
    if (matching > cap)
        return { shown: cap, total: matching };
    if (matching < base)
        return { shown: matching, total: base };
    return { shown: matching, total: matching };
}
/** WHY: the widest count typing can bring; laid out hidden, so the text box after it does not move. */
export const widestCount = (rest, cap, noun) => ({ shown: Math.min(cap, rest), total: rest, noun });
