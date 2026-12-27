import type { ListNoun } from './listNarrowing';
/** WHY: numbers and a noun, never a sentence, so every list's count is worded and coloured the same by Count. */
export interface ListCount {
    shown: number;
    total: number;
    noun?: ListNoun;
}
/** WHY: the cap wins over narrowing: 500 of 3,894 when more rows match than the list draws, 12 of 63
 *  when fewer match than `base` (the list with nothing narrowed), else the one number twice. */
export declare function countNumbers(matching: number, base: number, cap: number): Pick<ListCount, 'shown' | 'total'>;
/** WHY: the widest count typing can bring; laid out hidden, so the text box after it does not move. */
export declare const widestCount: (rest: number, cap: number, noun?: ListNoun) => ListCount;
/** WHY: "Documents 500 of 1,171 documents" says it twice, so a title that names the rows leaves the count its numbers alone. */
export declare function nounBeside(title: string | undefined, noun: ListNoun | undefined): ListNoun | undefined;
