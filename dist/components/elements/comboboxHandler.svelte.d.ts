import type { MarkKind } from '../../util/statusMarks';
export interface MatchSegments {
    before: string;
    match: string;
    after: string;
}
export interface ComboboxItem<V> {
    value: V;
    code: string;
    label: string;
    sublabel?: string;
    mark?: MarkKind;
    /** WHY: listed but muted, as no row on the list has it. */
    resting?: boolean;
}
export declare const fullTextOf: (item: ComboboxItem<unknown>, showCode: boolean) => string;
export declare class ComboboxHandler<V> {
    items: ComboboxItem<V>[];
    selectedValue: V;
    inputText: string;
    open: boolean;
    highlightedIndex: number;
    readonly allowFreeText: boolean;
    readonly clearAfterSelect: boolean;
    readonly showCode: boolean;
    readonly searched: boolean;
    /** WHY: a list people open to look through: it opens on every entry, whatever is chosen, and
     *  narrows only once something is typed. */
    readonly choice: boolean;
    /** WHY: free text with entries on offer: it opens on every entry whatever the box holds, takes an entry only when
     *  it is picked, and says nothing when none matches. */
    readonly suggests: boolean;
    private typedSinceOpen;
    /** WHY: a searched list changes as the person types, so the chosen entry may not be in it. */
    knownSelectedItem: ComboboxItem<V>;
    constructor(options?: {
        allowFreeText?: boolean;
        clearAfterSelect?: boolean;
        showCode?: boolean;
        searched?: boolean;
        choice?: boolean;
        suggests?: boolean;
    });
    private _blurTimer;
    selectedItem: ComboboxItem<V>;
    /** WHY: in free-text mode the input shows the plain value so it round-trips to what is stored;
     *  a typed value with no item falls back to String(selectedValue). */
    selectedLabel: string;
    private displayText;
    get opensOnEveryEntry(): boolean;
    showsEveryEntry: boolean;
    filtered: ComboboxItem<V>[];
    /**
     * WHY: derived, not written, so no $effect writes back. In select mode a non-empty filter
     * highlights the top match so Enter takes it; free-text mode does not, or Enter would swap the
     * typed value for an item (a lone match is still highlighted). An index past the end of a
     * shrunk list clamps to -1 rather than shifting to another item.
     */
    effectiveHighlightedIndex: number;
    setItems(items: ComboboxItem<V>[]): void;
    setKnownSelectedItem(item: ComboboxItem<V> | null): void;
    setSelected(value: V | null): void;
    handleInput(text: string): void;
    handleFocus(): void;
    handleKeydown(e: KeyboardEvent, onchange: (v: V | null) => void): boolean;
    selectItem(item: ComboboxItem<V>, onchange: (v: V | null) => void): void;
    clear(onchange: (v: V | null) => void): void;
    close(): void;
    acceptFreeText(onchange: (v: V | null) => void): void;
    highlightSegments(text: string): MatchSegments | null;
    handleBlur(onchange?: (v: V | null) => void): void;
}
