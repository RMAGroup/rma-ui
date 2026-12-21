// INVARIANT(validate-tokens.ts): StatusMark.svelte is the only thing that draws a status mark; the
// validator fails the retired status classes.
// WHY: the mark carries shape as well as colour, because colour alone fails anyone who cannot tell two
// hues apart. Marks are decorative beside the word and carry no ARIA, by the app's standing rule.
export const STATUS_KINDS = ['draft', 'pending', 'changes', 'done', 'off'];
export const MARKS = {
    draft: { shape: 'ring', word: 'strong', meaning: 'Being prepared, or not started', isStatus: true },
    pending: { shape: 'half', word: 'strong', meaning: 'Someone is expected to act', isStatus: true },
    changes: { shape: 'dot', word: 'strong', meaning: 'Back with the requester', isStatus: true },
    done: { shape: 'tick', word: 'soft', meaning: 'Finished', isStatus: true },
    off: { shape: 'dash', word: 'soft', meaning: 'Out of the flow', isStatus: true },
    flag: { shape: 'diamond', word: 'strong', meaning: 'Attention: not a status', isStatus: false },
};
/** WHY: a row with a settled mark is a finished row and rests (dataTableRowAttrs.ts), so the rows
 *  that still need someone read first. */
export const isSettledMark = (mark) => mark != null && MARKS[mark].word === 'soft';
export const STATUS_BADGE_TONE = {
    draft: 'tag',
    pending: 'waiting',
    changes: 'attention',
    done: 'done',
    off: 'tag',
    flag: 'waiting',
};
