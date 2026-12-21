// CONTRACT(Browser): macOS draws native <option> text plain black whatever its CSS colour, so the
// status-tone options need this custom listbox instead of a <select>. One instance per mounted
// Selector, not a singleton. The overlayRegistry pairing belongs to Selector.svelte, not here.
import { untrack } from 'svelte';
const BLUR_CLOSE_DELAY_MS = 150;
const TYPE_AHEAD_RESET_MS = 600;
export class SelectorHandler {
    items = $state([]);
    selectedValue = $state(null);
    open = $state(false);
    highlightedIndex = $state(-1);
    _blurTimer = null;
    _typeAheadBuffer = '';
    _typeAheadTimer = null;
    selectedItem = $derived(this.items.find((it) => it.value === this.selectedValue) ?? null);
    effectiveHighlightedIndex = $derived.by(() => {
        const len = this.items.length;
        if (len === 0)
            return -1;
        return this.highlightedIndex >= len ? -1 : this.highlightedIndex;
    });
    setItems(items, placeholderLabel) {
        this.items = placeholderLabel !== undefined
            ? [{ value: null, label: placeholderLabel }, ...items]
            : items;
    }
    setSelected(value) {
        this.selectedValue = value;
    }
    cancelBlurTimer() {
        if (this._blurTimer !== null) {
            clearTimeout(this._blurTimer);
            this._blurTimer = null;
        }
    }
    cancelTypeAheadTimer() {
        if (this._typeAheadTimer !== null) {
            clearTimeout(this._typeAheadTimer);
            this._typeAheadTimer = null;
        }
    }
    openList() {
        if (this.open)
            return;
        this.cancelBlurTimer();
        this.open = true;
        this.highlightedIndex = this.items.findIndex((it) => it.value === this.selectedValue);
    }
    close() {
        if (!this.open)
            return;
        this.cancelBlurTimer();
        this.open = false;
        this.highlightedIndex = -1;
    }
    /**
     * WHY: untrack() so a caller's route $effect does not also track `open` through close()'s
     * guard; otherwise openList() re-runs that effect and closes the popup in the same flush.
     */
    closeOnRouteChange() {
        untrack(() => this.close());
    }
    toggle() {
        if (this.open)
            this.close();
        else
            this.openList();
    }
    moveHighlight(delta) {
        const len = this.items.length;
        if (len === 0)
            return;
        const current = this.effectiveHighlightedIndex;
        if (current === -1) {
            this.highlightedIndex = delta > 0 ? 0 : len - 1;
            return;
        }
        this.highlightedIndex = Math.min(Math.max(current + delta, 0), len - 1);
    }
    selectItem(item, onchange) {
        this.cancelBlurTimer();
        this.selectedValue = item.value;
        this.close();
        onchange(item.value);
    }
    isTypeAheadKey(e) {
        return e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
    }
    /**
     * WHY: a native <select> jumps by typed letters, so Selector keeps that (the ARIA APG type-ahead):
     * distinct letters build a prefix, a repeated letter cycles through the items starting with it,
     * and the search starts after the current item, wrapping.
     */
    handleTypeAhead(char, onchange) {
        const lower = char.toLowerCase();
        const isRepeatOfSameChar = this._typeAheadBuffer.length > 0 &&
            this._typeAheadBuffer.split('').every((c) => c === lower);
        this._typeAheadBuffer = isRepeatOfSameChar ? this._typeAheadBuffer + lower : lower;
        this.cancelTypeAheadTimer();
        this._typeAheadTimer = setTimeout(() => {
            this._typeAheadBuffer = '';
            this._typeAheadTimer = null;
        }, TYPE_AHEAD_RESET_MS);
        const searchTerm = isRepeatOfSameChar ? lower : this._typeAheadBuffer;
        const len = this.items.length;
        if (len === 0)
            return;
        const currentIndex = this.open
            ? this.effectiveHighlightedIndex
            : this.items.findIndex((it) => it.value === this.selectedValue);
        const startAt = (currentIndex + 1 + len) % len;
        for (let offset = 0; offset < len; offset++) {
            const idx = (startAt + offset) % len;
            const item = this.items[idx];
            if (item.label.toLowerCase().startsWith(searchTerm)) {
                if (this.open) {
                    this.highlightedIndex = idx;
                }
                else {
                    this.selectItem(item, onchange);
                }
                return;
            }
        }
    }
    handleTriggerKeydown(e, onchange) {
        if (!this.open) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                this.openList();
                if (this.effectiveHighlightedIndex === -1) {
                    this.moveHighlight(e.key === 'ArrowDown' ? 1 : -1);
                }
                return true;
            }
            if (e.key === 'Enter' || e.key === ' ') {
                this.openList();
                return true;
            }
            if (this.isTypeAheadKey(e)) {
                this.handleTypeAhead(e.key, onchange);
                return true;
            }
            return false;
        }
        if (e.key === 'Escape') {
            this.close();
            return true;
        }
        if (e.key === 'ArrowDown') {
            this.moveHighlight(1);
            return true;
        }
        if (e.key === 'ArrowUp') {
            this.moveHighlight(-1);
            return true;
        }
        if (e.key === 'Home') {
            if (this.items.length > 0)
                this.highlightedIndex = 0;
            return true;
        }
        if (e.key === 'End') {
            if (this.items.length > 0)
                this.highlightedIndex = this.items.length - 1;
            return true;
        }
        if (e.key === 'Enter' || e.key === ' ') {
            const item = this.items[this.effectiveHighlightedIndex];
            if (item) {
                this.selectItem(item, onchange);
            }
            else {
                this.close();
            }
            return true;
        }
        if (e.key === 'Tab') {
            this.close();
            return false;
        }
        if (this.isTypeAheadKey(e)) {
            this.handleTypeAhead(e.key, onchange);
            return true;
        }
        return false;
    }
    /** WHY: the delay lets an option's mousedown select (and cancel this timer) before the fallback
     *  close for a real outside click; 150 ms, as in comboboxHandler. */
    handleBlur() {
        this.cancelBlurTimer();
        this._blurTimer = setTimeout(() => {
            this._blurTimer = null;
            this.close();
        }, BLUR_CLOSE_DELAY_MS);
    }
    destroy() {
        this.cancelBlurTimer();
        this.cancelTypeAheadTimer();
    }
}
