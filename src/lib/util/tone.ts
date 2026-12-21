// MUST-MATCH(elements.css): each variant is a `.tone-*` class. A tone colours plain text that is not a
// status; a status is a StatusMark (statusMarks.ts), never a coloured word.
export type ToneVariant = 'success' | 'warning' | 'danger' | 'info' | 'default' | 'muted';
