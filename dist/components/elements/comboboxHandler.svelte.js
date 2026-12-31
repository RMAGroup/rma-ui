// WHY: one instance per mounted Combobox, not a singleton: each has its own input text, open
// state and highlight.
import { codeAndName } from '../../util/codeAndName';
import { joinPresentWithDots, plainSpaces } from '../../util/separators';
/** WHY: the "All customers" or "Not set" row stands for no choice, so typed text never matches it. */
const isNoChoice = (item) => item.value === null || item.value === '';
export const fullTextOf = (item, showCode) => joinPresentWithDots([showCode ? item.code : null, item.label, item.sublabel]);
export class ComboboxHandler {
    items = $state([]);
    selectedValue = $state(null);
    inputText = $state('');
    open = $state(false);
    highlightedIndex = $state(-1);
    allowFreeText;
    clearAfterSelect;
    showCode;
    searched;
    /** WHY: a list people open to look through: it opens on every entry, whatever is chosen, and
     *  narrows only once something is typed. */
    choice;
    /** WHY: free text with entries on offer: it opens on every entry whatever the box holds, takes an entry only when
     *  it is picked, and says nothing when none matches. */
    suggests;
    typedSinceOpen = $state(false);
    /** WHY: a searched list changes as the person types, so the chosen entry may not be in it. */
    knownSelectedItem = $state(null);
    constructor(options) {
        this.choice = options?.choice ?? false;
        this.suggests = options?.suggests ?? false;
        this.showCode = options?.showCode ?? true;
        this.searched = options?.searched ?? false;
        this.allowFreeText = this.suggests || (options?.allowFreeText ?? false);
        this.clearAfterSelect = options?.clearAfterSelect ?? false;
    }
    _blurTimer = null;
    selectedItem = $derived(this.items.find((it) => it.value === this.selectedValue)
        ?? (this.knownSelectedItem?.value === this.selectedValue ? this.knownSelectedItem : null));
    /** WHY: in free-text mode the input shows the plain value so it round-trips to what is stored;
     *  a typed value with no item falls back to String(selectedValue). */
    selectedLabel = $derived.by(() => {
        if (this.allowFreeText) {
            if (this.selectedItem)
                return String(this.selectedItem.value);
            if (this.selectedValue !== null && this.selectedValue !== undefined && this.selectedValue !== '')
                return String(this.selectedValue);
            return '';
        }
        return this.selectedItem ? this.displayText(this.selectedItem) : '';
    });
    displayText(item) {
        // WHY: plain spaces: the held dash of codeAndName is for rendered text, not a field's value.
        return this.showCode ? plainSpaces(codeAndName(item.code, item.label)) : item.label;
    }
    get opensOnEveryEntry() {
        return this.choice || this.suggests;
    }
    showsEveryEntry = $derived.by(() => this.opensOnEveryEntry && !this.typedSinceOpen);
    filtered = $derived.by(() => {
        const q = this.inputText.trim().toLowerCase();
        // WHY: a server search has already matched and ranked the items, on more than the label shows
        // (an alternative name, a UN/LOCODE, an email).
        if (!q || this.searched || this.showsEveryEntry)
            return this.items;
        const codeFirst = [];
        const labelRest = [];
        for (const it of this.items) {
            if (isNoChoice(it))
                continue;
            const codeMatch = this.showCode && it.code.toLowerCase().startsWith(q);
            if (codeMatch) {
                codeFirst.push(it);
                continue;
            }
            const nameMatch = it.label.toLowerCase().includes(q) ||
                (it.sublabel?.toLowerCase().includes(q) ?? false);
            if (nameMatch) {
                labelRest.push(it);
            }
        }
        return [...codeFirst, ...labelRest];
    });
    /**
     * WHY: derived, not written, so no $effect writes back. In select mode a non-empty filter
     * highlights the top match so Enter takes it; free-text mode does not, or Enter would swap the
     * typed value for an item (a lone match is still highlighted). An index past the end of a
     * shrunk list clamps to -1 rather than shifting to another item.
     */
    effectiveHighlightedIndex = $derived.by(() => {
        const len = this.filtered.length;
        if (len === 0)
            return -1;
        const clamped = this.highlightedIndex >= len ? -1 : this.highlightedIndex;
        if (clamped === -1 && this.showsEveryEntry)
            return this.items.findIndex((it) => it.value === this.selectedValue);
        if (clamped === -1) {
            if (!this.allowFreeText && this.inputText.trim() !== '') {
                return 0;
            }
            if (len === 1 && !this.suggests)
                return 0;
        }
        return clamped;
    });
    setItems(items) {
        this.items = items;
        // WHY: a restored draft sets the selection before its items load; re-sync so the field is not
        // left blank.
        if (!this.open) {
            this.inputText = this.selectedLabel;
        }
    }
    setKnownSelectedItem(item) {
        this.knownSelectedItem = item;
        if (!this.open) {
            this.inputText = this.selectedLabel;
        }
    }
    setSelected(value) {
        this.selectedValue = value;
        if (!this.open) {
            this.inputText = this.selectedLabel;
        }
    }
    handleInput(text) {
        this.inputText = text;
        this.open = true;
        this.highlightedIndex = -1;
        this.typedSinceOpen = true;
    }
    handleFocus() {
        this.typedSinceOpen = false;
        // WHY: cancel a pending blur close so a quick re-focus does not collapse the list.
        if (this._blurTimer !== null) {
            clearTimeout(this._blurTimer);
            this._blurTimer = null;
        }
        this.open = true;
        this.highlightedIndex = -1;
    }
    handleKeydown(e, onchange) {
        if (!this.open) {
            if (e.key === 'ArrowDown' || e.key === 'Enter') {
                this.open = true;
                this.typedSinceOpen = false;
                this.highlightedIndex = this.opensOnEveryEntry ? -1 : 0;
                return true;
            }
            return false;
        }
        if (e.key === 'Escape') {
            this.close();
            return true;
        }
        if (e.key === 'ArrowDown') {
            const max = this.filtered.length - 1;
            // WHY: advance from the effective index, so ArrowDown on an auto-highlighted lone match stays at 0.
            this.highlightedIndex = Math.min(this.effectiveHighlightedIndex + 1, max);
            return true;
        }
        if (e.key === 'ArrowUp') {
            this.highlightedIndex = Math.max(this.effectiveHighlightedIndex - 1, 0);
            return true;
        }
        if (e.key === 'Enter') {
            const item = this.filtered[this.effectiveHighlightedIndex];
            if (item) {
                this.selectItem(item, onchange);
            }
            else if (this.allowFreeText) {
                this.acceptFreeText(onchange);
            }
            else {
                this.close();
            }
            return true;
        }
        if (e.key === 'Tab') {
            // WHY: in free-text mode stay open, so the blur that follows Tab accepts the typed text.
            if (!this.allowFreeText) {
                this.close();
            }
            return false;
        }
        return false;
    }
    selectItem(item, onchange) {
        if (this._blurTimer !== null) {
            clearTimeout(this._blurTimer);
            this._blurTimer = null;
        }
        this.open = false;
        this.highlightedIndex = -1;
        if (this.clearAfterSelect) {
            // WHY: the parent drops picked items from its list, which is what prevents a double add.
            this.selectedValue = null;
            this.inputText = '';
        }
        else {
            this.selectedValue = item.value;
            this.knownSelectedItem = item;
            this.inputText = this.allowFreeText ? String(item.value) : this.displayText(item);
        }
        onchange(item.value);
    }
    clear(onchange) {
        if (this._blurTimer !== null) {
            clearTimeout(this._blurTimer);
            this._blurTimer = null;
        }
        this.selectedValue = null;
        this.inputText = '';
        this.open = false;
        this.highlightedIndex = -1;
        onchange(this.allowFreeText ? '' : null);
    }
    close() {
        this.open = false;
        this.highlightedIndex = -1;
        this.inputText = this.selectedLabel;
    }
    acceptFreeText(onchange) {
        const text = this.inputText.trim();
        this.open = false;
        this.highlightedIndex = -1;
        if (text === '') {
            this.selectedValue = null;
            this.inputText = '';
            onchange('');
        }
        else {
            this.selectedValue = text;
            this.inputText = text;
            onchange(text);
        }
    }
    highlightSegments(text) {
        const q = this.inputText.trim();
        if (!q || this.showsEveryEntry)
            return null;
        const idx = text.toLowerCase().indexOf(q.toLowerCase());
        if (idx === -1)
            return null;
        return {
            before: text.slice(0, idx),
            match: text.slice(idx, idx + q.length),
            after: text.slice(idx + q.length),
        };
    }
    handleBlur(onchange) {
        // WHY: the 150 ms delay lets a click on an option land before blur closes the list;
        // selectItem cancels the timer, so there is no double close.
        this._blurTimer = setTimeout(() => {
            this._blurTimer = null;
            if (this.open) {
                if (this.allowFreeText && onchange) {
                    this.acceptFreeText(onchange);
                }
                else {
                    this.close();
                }
            }
        }, 150);
    }
}
