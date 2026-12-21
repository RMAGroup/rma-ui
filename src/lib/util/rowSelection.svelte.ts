// WHY: the ticked rows of one table, kept apart from the rows themselves, so a table that reloads
// keeps its ticks on the rows still there and a selection bar reads the count from one place.

export class RowSelection<K extends string | number = number> {
  private picked = $state<K[]>([]);

  ids = $derived([...this.picked]);
  count = $derived(this.picked.length);

  has = (id: K): boolean => this.picked.includes(id);

  toggle = (id: K, on: boolean): void => {
    if (on === this.has(id)) return;
    this.picked = on ? [...this.picked, id] : this.picked.filter((p) => p !== id);
  };

  allOf = (ids: readonly K[]): boolean => ids.length > 0 && ids.every(this.has);

  setAll = (ids: readonly K[], on: boolean): void => {
    this.picked = on ? [...new Set([...this.picked, ...ids])] : this.picked.filter((p) => !ids.includes(p));
  };

  keepOnly = (ids: readonly K[]): void => {
    const kept = this.picked.filter((p) => ids.includes(p));
    if (kept.length !== this.picked.length) this.picked = kept;
  };

  clear = (): void => {
    if (this.picked.length > 0) this.picked = [];
  };
}
