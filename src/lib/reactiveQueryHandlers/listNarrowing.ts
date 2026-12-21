// INVARIANT(listNarrowing.test.ts): every count follows the other controls but ignores its own
// dimension (a stage's count ignores the pressed stage, a tick's its tick, a dropdown's its
// dropdown), so each reads "what you would get if you chose this". Rows are never paged: the table
// draws the newest LIST_ROW_CAP, so counts, options and Download stay true. This half has no runes,
// DOM or router so every rule is unit tested; the design is in .claude/skills/filtering-views.
import type { MarkKind } from '$lib/util/statusMarks';
import { formatNumber } from '$lib/util/formatNumber';

/** WHY: more rows are kept, counted and downloaded; a list is never paged. */
export const LIST_ROW_CAP = 500;

export const ALL_STAGES = 'all';

export interface StageDef<Row> {
  /** INVARIANT(listNarrowing.test.ts): never `ALL_STAGES`, which is the All button's value. */
  key: string;
  label: string;
  mark: MarkKind | null;
  matches: (row: Row) => boolean;
  /** WHY: All leaves these rows out (Removed), so while pressed the count is its own number alone;
   *  "2 of 3,893" would not add up. */
  outsideAll?: boolean;
}

export interface TickDef<Row> {
  key: string;
  label: string;
  mark?: MarkKind | null;
  matches: (row: Row) => boolean;
  /**
   * WHY: a tick that depends on something not known at first (Mine needs the signed-in user) returns
   * false until it is, so it is not drawn, counted or narrowing instead of showing "Mine 0" and
   * changing once the user resolves.
   */
  available?: () => boolean;
}

export interface FacetOption {
  value: string;
  label: string;
}

export interface FacetDef<Row> {
  key: string;
  singular: string;
  plural: string;
  /** WHY: replaces the placeholder wholesale ("Any age" for a cumulative list, where "All 3 ages" reads oddly). */
  allLabel?: string;
  /**
   * WHY: labels a chosen value no loaded row carries, so an internal code is shown only when the
   * value IS the label. Without it the label comes from a loaded row, else the value itself.
   */
  labelFor?: (value: string) => string | undefined;
  /** WHY: a row may fall under several options (an age of a year is also over six months) or none. */
  optionsOf: (row: Row) => FacetOption[];
  /** WHY: `count` (default) puts most rows first; `given` keeps the order options first appear in. */
  order?: 'count' | 'given';
  /** WHY: keeps the dropdown drawn with one value or none, so a control that follows another one
   *  (the picked roles) does not come and go. */
  alwaysOffered?: boolean;
}

export interface NarrowingConfig<Row> {
  /** WHY: left out when the server owns the text, so the box narrows nothing locally. */
  searchText?: (row: Row) => string;
  stages?: { items: StageDef<Row>[]; allMatches?: (row: Row) => boolean };
  ticks?: TickDef<Row>[];
  facets?: FacetDef<Row>[];
}

export interface NarrowingState {
  text: string;
  /** WHY: null means All. */
  stage: string | null;
  ticks: Readonly<Record<string, boolean>>;
  /** WHY: null or absent means all. */
  facets: Readonly<Record<string, string | null | undefined>>;
}

export interface StageCount {
  key: string;
  label: string;
  mark: MarkKind | null;
  count: number;
}

export interface TickCount {
  key: string;
  label: string;
  mark: MarkKind | null;
  count: number;
  checked: boolean;
}

export interface FacetView {
  key: string;
  /** WHY: the placeholder is also the "all" row: "All 3 requesters". */
  placeholder: string;
  value: string | null;
  /** WHY: every value the LOADED rows offer stays listed and selectable, at rest when its count is 0. */
  /** WHY: a stage offered as a dropdown keeps the mark the table draws beside its status. */
  items: { value: string; label: string; count: number; resting: boolean; mark?: MarkKind }[];
  /**
   * WHY: decided from the LOADED rows only (two or more values, or one chosen), never from what is
   * showing, so a keystroke can neither add nor remove a control.
   */
  offered: boolean;
  /** WHY: too many items to scroll, so FilterBar draws a box that narrows them as the person types. */
  typed?: boolean;
}

export interface Analysis<Row> {
  /** WHY: NOT cut to the cap, so counts and Download see every match. */
  matching: Row[];
  allCount: number;
  stages: StageCount[];
  ticks: TickCount[];
  facets: FacetView[];
  /** WHY: ignores what is typed or pressed, because it is the denominator of "12 of 63". */
  baseCount: number;
  /** WHY: ignores what is typed or ticked, because it is the denominator for a stage outside All. */
  stageSizes: Record<string, number>;
}

const DIM_TEXT = 'text';
const DIM_STAGE = 'stage';
const tickDim = (key: string) => `tick:${key}`;
const facetDim = (key: string) => `facet:${key}`;

export function normalizeText(text: string): string {
  return text.trim().toLowerCase();
}

/**
 * WHY: one pass records which dimensions each row fails; a row that fails only dimension D still
 * counts toward D's own numbers.
 */
export function analyze<Row>(rows: readonly Row[], config: NarrowingConfig<Row>, state: NarrowingState): Analysis<Row> {
  const q = normalizeText(state.text);
  const stageDefs = config.stages?.items ?? [];
  const allMatches = config.stages?.allMatches ?? (() => true);
  const pressed = state.stage === null ? null : stageDefs.find((s) => s.key === state.stage) ?? null;
  const ticks = (config.ticks ?? []).filter((t) => t.available?.() ?? true);
  const facets = config.facets ?? [];

  const matching: Row[] = [];
  const stageCounts = new Map<string, number>(stageDefs.map((s) => [s.key, 0]));
  const stageSizes: Record<string, number> = Object.fromEntries(stageDefs.map((s) => [s.key, 0]));
  let allCount = 0;
  let baseCount = 0;
  const tickCounts = new Map<string, number>(ticks.map((t) => [t.key, 0]));
  // WHY: records every option a LOADED row carries, whatever else the row fails, so the dropdown lists
  // all of them and a chosen one that nothing passes keeps its real label.
  const facetAll = facets.map(() => new Map<string, { label: string; first: number }>());
  const facetCounts = facets.map(() => new Map<string, number>());
  let facetOrder = 0;

  for (const row of rows) {
    const failed: string[] = [];
    if (q && config.searchText && !config.searchText(row).toLowerCase().includes(q)) failed.push(DIM_TEXT);
    const inAll = allMatches(row);
    if (inAll) baseCount++;
    for (const s of stageDefs) if (s.matches(row)) stageSizes[s.key]++;
    if (pressed ? !pressed.matches(row) : !inAll) failed.push(DIM_STAGE);
    for (const t of ticks) {
      if (state.ticks[t.key] && !t.matches(row)) failed.push(tickDim(t.key));
    }
    const chosen = facets.map((f) => state.facets[f.key] ?? null);
    const rowOptions = facets.map((f) => f.optionsOf(row));
    rowOptions.forEach((options, i) => {
      for (const o of options) if (!facetAll[i].has(o.value)) facetAll[i].set(o.value, { label: o.label, first: facetOrder++ });
    });
    facets.forEach((f, i) => {
      const want = chosen[i];
      if (want !== null && !rowOptions[i].some((o) => o.value === want)) failed.push(facetDim(f.key));
    });

    const passesAllBut = (dim: string) => failed.length === 0 || (failed.length === 1 && failed[0] === dim);

    if (failed.length === 0) matching.push(row);

    if (stageDefs.length > 0 && passesAllBut(DIM_STAGE)) {
      if (inAll) allCount++;
      for (const s of stageDefs) {
        if (s.matches(row)) stageCounts.set(s.key, (stageCounts.get(s.key) ?? 0) + 1);
      }
    }
    for (const t of ticks) {
      if (passesAllBut(tickDim(t.key)) && t.matches(row)) tickCounts.set(t.key, (tickCounts.get(t.key) ?? 0) + 1);
    }
    facets.forEach((f, i) => {
      if (!passesAllBut(facetDim(f.key))) return;
      for (const o of rowOptions[i]) facetCounts[i].set(o.value, (facetCounts[i].get(o.value) ?? 0) + 1);
    });
  }

  return {
    matching,
    allCount,
    baseCount,
    stageSizes,
    stages: stageDefs.map((s) => ({ key: s.key, label: s.label, mark: s.mark, count: stageCounts.get(s.key) ?? 0 })),
    ticks: ticks.map((t) => ({
      key: t.key,
      label: t.label,
      mark: t.mark ?? null,
      count: tickCounts.get(t.key) ?? 0,
      checked: !!state.ticks[t.key],
    })),
    facets: facets.map((f, i) => facetView(f, facetAll[i], facetCounts[i], state.facets[f.key] ?? null)),
  };
}

function facetView(
  def: FacetDef<unknown>,
  all: Map<string, { label: string; first: number }>,
  counts: Map<string, number>,
  chosen: string | null,
): FacetView {
  const entries = [...all.entries()].map(([value, v]) => ({
    value,
    label: v.label,
    count: counts.get(value) ?? 0,
    first: v.first,
  }));
  if (def.order === 'given') entries.sort((a, b) => a.first - b.first);
  else entries.sort((a, b) => b.count - a.count || (a.label < b.label ? -1 : a.label > b.label ? 1 : 0));
  // WHY: a chosen value no loaded row carries (a new window replaced the rows) stays listed at zero,
  // under its real label, so it can be seen and undone.
  if (chosen !== null && !all.has(chosen)) {
    entries.unshift({ value: chosen, label: def.labelFor?.(chosen) ?? chosen, count: 0, first: -1 });
  }
  // WHY: "All 3 requesters" counts values left after text, stage and ticks narrow the rows, while
  // the list below keeps every value.
  const present = entries.filter((e) => e.count > 0).length;
  return {
    key: def.key,
    placeholder: present === 0 ? `No ${def.plural}` : (def.allLabel ?? `All ${present} ${present === 1 ? def.singular : def.plural}`),
    offered: def.alwaysOffered === true || all.size >= 2 || chosen !== null,
    value: chosen,
    items: entries.map((e) => ({
      value: e.value,
      label: `${e.label} (${formatNumber(e.count)})`,
      count: e.count,
      resting: e.count === 0,
    })),
  };
}

export interface CountFigure {
  text: string;
  singular: boolean;
}

/**
 * WHY: the cap wins over narrowing: "500 of 3,894" when more rows match than the table draws,
 * "12 of 63" when narrower than `base` (the list with nothing narrowed), else "63".
 */
export function countFigure(matching: number, base: number, cap: number = LIST_ROW_CAP): CountFigure {
  if (matching > cap) return { text: `${formatNumber(cap)} of ${formatNumber(matching)}`, singular: false };
  if (matching < base) return { text: `${formatNumber(matching)} of ${formatNumber(base)}`, singular: false };
  return { text: formatNumber(matching), singular: matching === 1 };
}

export interface ListNoun {
  one: string;
  many: string;
}

export function countLabel(figure: CountFigure, noun: ListNoun): string {
  return `${figure.text} ${figure.singular ? noun.one : noun.many}`;
}

export function downloadLabel(matching: number, cap: number = LIST_ROW_CAP): string {
  return matching > cap ? `Download all ${formatNumber(matching)}` : 'Download';
}
