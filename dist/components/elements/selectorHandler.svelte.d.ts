import type { MarkKind } from '../../util/statusMarks';
/** WHY: `value: null` is reserved for the placeholder item that setItems puts at index 0. */
export interface SelectorItem<V> {
    value: V | null;
    label: string;
    mark?: MarkKind;
    resting?: boolean;
}
export declare class SelectorHandler<V> {
    items: SelectorItem<V>[];
    selectedValue: V;
    open: boolean;
    highlightedIndex: number;
    private _blurTimer;
    private _typeAheadBuffer;
    private _typeAheadTimer;
    selectedItem: SelectorItem<V>;
    effectiveHighlightedIndex: number;
    setItems(items: SelectorItem<V>[], placeholderLabel: string | undefined): void;
    setSelected(value: V | null): void;
    private cancelBlurTimer;
    private cancelTypeAheadTimer;
    openList(): void;
    close(): void;
    /**
     * WHY: untrack() so a caller's route $effect does not also track `open` through close()'s
     * guard; otherwise openList() re-runs that effect and closes the popup in the same flush.
     */
    closeOnRouteChange(): void;
    toggle(): void;
    moveHighlight(delta: number): void;
    selectItem(item: SelectorItem<V>, onchange: (value: V | null) => void): void;
    private isTypeAheadKey;
    /**
     * WHY: a native <select> jumps by typed letters, so Selector keeps that (the ARIA APG type-ahead):
     * distinct letters build a prefix, a repeated letter cycles through the items starting with it,
     * and the search starts after the current item, wrapping.
     */
    handleTypeAhead(char: string, onchange: (value: V | null) => void): void;
    handleTriggerKeydown(e: KeyboardEvent, onchange: (value: V | null) => void): boolean;
    /** WHY: the delay lets an option's mousedown select (and cancel this timer) before the fallback
     *  close for a real outside click; 150 ms, as in comboboxHandler. */
    handleBlur(): void;
    destroy(): void;
}
