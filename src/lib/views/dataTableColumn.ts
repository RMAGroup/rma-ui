// WHY: module-level, not inside DataTableCell, which is created per row and column. The cell class
// names are built here so header and body cells agree and no .svelte file writes a class twice
// (validate-component-classes reads markup only).

import type { DataTableColumn } from '$lib/components/layout/DataTable.svelte';

export type SortDir = 'asc' | 'desc';

export interface ColumnPlace {
  pinned?: boolean;
  afterOpen?: boolean;
  groupStart?: boolean;
}

/** WHY: two columns may share a `key` as long as at most one omits `id`. */
export const colId = <T extends object>(col: DataTableColumn<T>): string => col.id ?? col.key;

const countable = <T extends object>(columns: DataTableColumn<T>[]): DataTableColumn<T>[] =>
  columns.filter((c) => !c.open);

/** WHY: when any column sets `required: true` that set is the whole rule; otherwise the first
 *  `requiredFirstColumns` non-Open columns (at least 1) are, so a table always keeps one. */
export const requiredColumnIds = <T extends object>(
  columns: DataTableColumn<T>[],
  requiredFirstColumns = 1,
): Set<string> => {
  const cols = countable(columns);
  const explicit = cols.filter((c) => c.required);
  if (explicit.length > 0) return new Set(explicit.map(colId));
  const n = Math.max(1, Math.floor(requiredFirstColumns) || 1);
  return new Set(cols.slice(0, n).map(colId));
};

export const showsColumnToggle = <T extends object>(
  columns: DataTableColumn<T>[],
  required: ReadonlySet<string>,
): boolean => countable(columns).some((c) => !required.has(colId(c)));

/** WHY: `known` lets a column added later take its own `defaultHidden`: a column the saved state
 *  has never seen was not chosen either way. `known` is null for the bare-array format. */
export interface SavedColumns {
  hidden: string[];
  known: string[] | null;
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((id): id is string => typeof id === 'string') : []);

export const parseSavedColumns = (raw: string | null): SavedColumns | null | 'invalid' => {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return 'invalid';
  }
  if (Array.isArray(parsed)) return { hidden: strings(parsed), known: null };
  if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { hidden?: unknown }).hidden)) {
    const { hidden, known } = parsed as { hidden: unknown[]; known?: unknown };
    return { hidden: strings(hidden), known: Array.isArray(known) ? strings(known) : null };
  }
  return 'invalid';
};

export const restoreHiddenColumns = <T extends object>(
  columns: DataTableColumn<T>[],
  saved: readonly string[] | null,
  required: ReadonlySet<string>,
  known?: readonly string[] | null,
): Set<string> => {
  const toggleable = countable(columns).filter((c) => !required.has(colId(c)));
  if (saved === null) return new Set(toggleable.filter((c) => c.defaultHidden).map(colId));
  const ids = new Set(toggleable.map(colId));
  const hidden = new Set(saved.filter((id) => ids.has(id)));
  if (known !== undefined) {
    const seen = new Set(known ?? []);
    for (const c of toggleable) if (c.defaultHidden && !seen.has(colId(c))) hidden.add(colId(c));
  }
  return hidden;
};

/** WHY: the ids of another column set under the same `name` are kept. */
export const saveColumnChoice = <T extends object>(
  columns: DataTableColumn<T>[],
  required: ReadonlySet<string>,
  previous: SavedColumns | null,
  next: ReadonlySet<string>,
): SavedColumns => {
  const current = new Set(countable(columns).filter((c) => !required.has(colId(c))).map(colId));
  return {
    hidden: [...(previous?.hidden ?? []).filter((id) => !current.has(id)), ...next],
    known: [...new Set([...(previous?.known ?? []), ...current])],
  };
};

export const canToggleColumn = <T extends object>(
  required: ReadonlySet<string>,
  col: DataTableColumn<T>,
): boolean => !col.open && !required.has(colId(col));

/** WHY: in "Show all" the toggle applies to that view (nothing hidden), so the checkboxes and the
 *  table keep agreeing. */
export const toggleHiddenColumn = <T extends object>(
  required: ReadonlySet<string>,
  hidden: ReadonlySet<string>,
  col: DataTableColumn<T>,
  revealAll: boolean,
): Set<string> | null => {
  if (!canToggleColumn(required, col)) return null;
  const next = new Set(revealAll ? new Set<string>() : hidden);
  const id = colId(col);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
};

/** WHY: on both th and td so the floor holds whichever cell the auto table layout measures. */
export const minWidthClass = <T extends object>(col: DataTableColumn<T>): string =>
  col.minWidth ? `dt-min-w-${col.minWidth}` : '';

const sharedClasses = <T extends object>(col: DataTableColumn<T>, place: ColumnPlace): string[] => [
  col.class ?? '',
  col.band ? `dt-band-${col.band}` : '',
  minWidthClass(col),
  place.pinned ? 'dt-fixed' : '',
  place.afterOpen ? 'dt-fixed-after-open' : '',
  place.groupStart ? 'dt-group-start' : '',
];

const joined = (classes: string[]): string | undefined => classes.filter(Boolean).join(' ') || undefined;

export const cellClass = <T extends object>(col: DataTableColumn<T>, place: ColumnPlace = {}): string | undefined =>
  joined([...sharedClasses(col, place), col.identifier ? 'dt-identifier' : '', col.open ? 'dt-open' : '']);

export const headerClass = <T extends object>(col: DataTableColumn<T>, place: ColumnPlace = {}): string | undefined =>
  joined([...sharedClasses(col, place), col.wrapHeader ? 'dt-head-wrap' : '', col.open ? 'dt-open' : '']);

/** WHY: always set on a pinned name cell, which elements.css clips; whether it is clipped would take
 *  a DOM measurement. */
export const pinnedTitle = <T extends object>(
  col: DataTableColumn<T>,
  place: ColumnPlace | undefined,
  value: unknown,
): string | undefined => {
  if (!place?.pinned || col.identifier || col.open) return undefined;
  return (typeof value === 'string' || typeof value === 'number') && value !== '' ? String(value) : undefined;
};

/** WHY: an identifier is never shortened: a clipped account number or code is a wrong one. */
export const truncateLimit = <T extends object>(col: DataTableColumn<T>): number | undefined =>
  col.identifier ? undefined : col.truncate;

export const badgeTokens = (value: unknown): string[] =>
  String(value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const leadsWithOpen = <T extends object>(visible: DataTableColumn<T>[]): boolean => !!visible[0]?.open;

/** WHY: only the first visible column (after a leading Open column) can be pinned, so a fixed
 *  column the person hides leaves the next one scrolling like the rest. */
export const pinnedColumnId = <T extends object>(visible: DataTableColumn<T>[]): string | null => {
  const first = visible[leadsWithOpen(visible) ? 1 : 0];
  return first?.fixed ? colId(first) : null;
};

export const pinnedOpenId = <T extends object>(visible: DataTableColumn<T>[]): string | null =>
  pinnedColumnId(visible) !== null && leadsWithOpen(visible) ? colId(visible[0]) : null;

export interface GroupSpan {
  key: string;
  label: string | null;
  colspan: number;
  pinned: boolean;
  afterOpen?: boolean;
  band?: 'money';
}

const groupOf = <T extends object>(col: DataTableColumn<T>): string | null => col.group ?? null;

/** WHY: the pinned column is always its own empty cell, so a group never spans a sticky cell and a
 *  scrolling one. A group is only neighbouring columns: the same name twice, apart, is two cells. */
export function groupSpans<T extends object>(
  visible: DataTableColumn<T>[],
  pinnedId: string | null,
): GroupSpan[] | null {
  if (!visible.some((c) => groupOf(c) !== null)) return null;
  const openId = pinnedOpenId(visible);
  const spans: GroupSpan[] = [];
  for (const col of visible) {
    const id = colId(col);
    const pinned = id === pinnedId || id === openId;
    const label = pinned ? null : groupOf(col);
    const last = spans[spans.length - 1];
    if (!pinned && last && !last.pinned && last.label === label) {
      last.colspan += 1;
      if (last.band !== col.band) delete last.band;
    } else {
      spans.push({
        key: id,
        label,
        colspan: 1,
        pinned,
        ...(id === pinnedId && openId !== null ? { afterOpen: true } : {}),
        ...(!pinned && col.band ? { band: col.band } : {}),
      });
    }
  }
  return spans;
}

export const groupHeadClass = (span: GroupSpan, groupStarts: ReadonlySet<string>): string | undefined =>
  joined([span.pinned ? 'dt-fixed' : '', span.band ? `dt-band-${span.band}` : '', span.afterOpen ? 'dt-fixed-after-open' : '', groupStarts.has(span.key) ? 'dt-group-start' : '']);

/** WHY: the first column has nothing to its left and the column after the pinned one already has
 *  the pinned edge, so neither gets a group rule. */
export function groupStartIds<T extends object>(
  visible: DataTableColumn<T>[],
  pinnedId: string | null,
): Set<string> {
  const starts = new Set<string>();
  if (!visible.some((c) => groupOf(c) !== null)) return starts;
  const openId = pinnedOpenId(visible);
  for (let i = 1; i < visible.length; i++) {
    const prev = visible[i - 1];
    if (colId(prev) === pinnedId || colId(prev) === openId) continue;
    if (groupOf(prev) !== groupOf(visible[i])) starts.add(colId(visible[i]));
  }
  return starts;
}

export interface TableLayout {
  pinnedId: string | null;
  groups: GroupSpan[] | null;
  places: ReadonlyMap<string, ColumnPlace>;
  groupStarts: ReadonlySet<string>;
}

export function tableLayout<T extends object>(visible: DataTableColumn<T>[]): TableLayout {
  const pinnedId = pinnedColumnId(visible);
  const openId = pinnedOpenId(visible);
  const groupStarts = groupStartIds(visible, pinnedId);
  const places = new Map<string, ColumnPlace>();
  for (const col of visible) {
    const id = colId(col);
    places.set(id, {
      pinned: id === pinnedId || id === openId,
      ...(id === pinnedId && openId !== null ? { afterOpen: true } : {}),
      groupStart: groupStarts.has(id),
    });
  }
  return { pinnedId, groups: groupSpans(visible, pinnedId), places, groupStarts };
}
