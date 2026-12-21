export declare const STATUS_KINDS: readonly ["draft", "pending", "changes", "done", "off"];
export type StatusKind = (typeof STATUS_KINDS)[number];
export type MarkKind = StatusKind | 'flag';
export type MarkShape = 'ring' | 'half' | 'dot' | 'tick' | 'dash' | 'diamond';
export interface MarkSpec {
    shape: MarkShape;
    word: 'strong' | 'soft';
    meaning: string;
    isStatus: boolean;
}
export declare const MARKS: Readonly<Record<MarkKind, MarkSpec>>;
/** WHY: `mark: null` is a word with no status behind it (a plain value in a status column). */
export interface StatusDisplay {
    label: string;
    mark: MarkKind | null;
}
/** WHY: a row with a settled mark is a finished row and rests (dataTableRowAttrs.ts), so the rows
 *  that still need someone read first. */
export declare const isSettledMark: (mark: MarkKind | null | undefined) => boolean;
export type StatusBadgeTone = 'tag' | 'waiting' | 'done' | 'attention';
export declare const STATUS_BADGE_TONE: Readonly<Record<MarkKind, StatusBadgeTone>>;
