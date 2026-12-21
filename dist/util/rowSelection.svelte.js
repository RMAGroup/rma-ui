// WHY: the ticked rows of one table, kept apart from the rows themselves, so a table that reloads
// keeps its ticks on the rows still there and a selection bar reads the count from one place.
export class RowSelection {
    picked = $state([]);
    ids = $derived([...this.picked]);
    count = $derived(this.picked.length);
    has = (id) => this.picked.includes(id);
    toggle = (id, on) => {
        if (on === this.has(id))
            return;
        this.picked = on ? [...this.picked, id] : this.picked.filter((p) => p !== id);
    };
    allOf = (ids) => ids.length > 0 && ids.every(this.has);
    setAll = (ids, on) => {
        this.picked = on ? [...new Set([...this.picked, ...ids])] : this.picked.filter((p) => !ids.includes(p));
    };
    keepOnly = (ids) => {
        const kept = this.picked.filter((p) => ids.includes(p));
        if (kept.length !== this.picked.length)
            this.picked = kept;
    };
    clear = () => {
        if (this.picked.length > 0)
            this.picked = [];
    };
}
