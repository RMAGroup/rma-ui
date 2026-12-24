import { countNumbers, widestCount, type ListCount } from '$lib/reactiveQueryHandlers/listCount';
import { formatNumber } from '$lib/util/formatNumber';
import {
  ALL_STAGES,
  LIST_ROW_CAP,
  analyze,
  countFigure,
  countLabel,
  downloadLabel,
  type FacetView,
  type ListNoun,
  type NarrowingConfig,
  type StageCount,
  type TickCount,
} from './listNarrowing';

export { ALL_STAGES, LIST_ROW_CAP } from './listNarrowing';
export type { ListNoun, NarrowingConfig } from './listNarrowing';

// WHY: each browser-filtered table owns ONE of these over its loaded rows, so the box, stages,
// ticks, dropdowns, count and Download can never disagree, and FilterBar.svelte only renders it.
// Rows come through a getter, not a copy, so everything derives from the table's own rows.
export class ListNarrowing<Row> {
  text = $state('');
  /** WHY: null means All. */
  stage = $state<string | null>(null);
  ticked = $state<Record<string, boolean>>({});
  chosen = $state<Record<string, string | null>>({});

  /** WHY: a server-capped list counts from the server's total, not the rows the browser holds. */
  serverTotal = $state<number | null>(null);
  serverCapped = $state(false);
  /** WHY: once text is typed only the rows the browser holds were searched, so they become the
   *  denominator ("11 of 50"). */
  serverTotalAtRestOnly = $state(false);
  /** WHY: while the rows are only the newest slice of a larger answer, dropdowns built from them
   *  would not tell the whole story. */
  facetsHidden = $state(false);

  readonly noun: ListNoun;
  readonly cap: number;
  /** WHY: counts what the list HAS, not what shows, so a keystroke cannot change the header's shape. */
  readonly facetCount: number;
  readonly tickCount: number;
  private readonly rows: () => readonly Row[];
  private readonly config: NarrowingConfig<Row>;

  constructor(rows: () => readonly Row[], config: NarrowingConfig<Row>, noun: ListNoun, cap: number = LIST_ROW_CAP) {
    this.rows = rows;
    this.config = config;
    this.noun = noun;
    this.cap = cap;
    this.facetCount = config.facets?.length ?? 0;
    this.tickCount = config.ticks?.length ?? 0;
  }

  private analysis = $derived.by(() =>
    analyze(this.rows(), this.config, {
      text: this.config.searchText ? this.text : '',
      stage: this.stage,
      ticks: this.ticked,
      // WHY: a hidden dropdown narrows nothing, whatever was chosen before it was hidden.
      facets: this.facetsHidden ? {} : this.chosen,
    }),
  );

  /** WHY: NOT cut to the cap: Download exports all of it. */
  matching = $derived(this.analysis.matching);

  /** WHY: the width the figure reserves is taken at rest, so typing does not change it. */
  private restBase = $derived(this.serverTotal ?? this.analysis.baseCount);

  total = $derived(this.serverCapped && this.serverTotal !== null ? this.serverTotal : this.matching.length);

  /** WHY: a stage outside All (Removed) is measured against its own rows: "1 of 2", not "2 of 3,893". */
  private figureBase = $derived.by(() => {
    const pressed = this.config.stages?.items.find((s) => s.key === this.stage);
    return pressed?.outsideAll ? this.analysis.stageSizes[pressed.key] : this.base;
  });

  private figureMatching = $derived(this.serverCapped ? this.total : this.matching.length);

  count = $derived.by((): ListCount => ({ ...countNumbers(this.figureMatching, this.figureBase, this.cap), noun: this.noun }));

  countReserve = $derived.by((): ListCount => widestCount(this.restBase, this.cap, this.noun));

  figure = $derived.by(() => countFigure(this.figureMatching, this.figureBase, this.cap));

  countText = $derived.by(() => countLabel(this.figure, this.noun));

  /** WHY: printed apart from the noun, because the figure never shrinks while the noun may be cut
   *  when the row is crowded. */
  figureText = $derived(this.figure.text);

  /** WHY: the widest figure ("102 of 102") is laid out hidden under the real one, so a keystroke
   *  never changes the row's width and the box (the last control) does not move while typing. */
  figureReserve = $derived(`${formatNumber(this.restBase)} of ${formatNumber(this.restBase)}`);

  nounText = $derived.by(() => (this.figure.singular ? this.noun.one : this.noun.many));

  downloadText = $derived.by(() => downloadLabel(this.total, this.cap));

  isNarrowed = $derived(
    this.text.trim() !== '' ||
      this.stage !== null ||
      Object.values(this.ticked).some(Boolean) ||
      (!this.facetsHidden && Object.values(this.chosen).some((v) => v != null)),
  );

  base = $derived(
    this.serverTotal !== null && !(this.serverTotalAtRestOnly && this.text.trim() !== '') ? this.serverTotal : this.analysis.baseCount,
  );

  emptyMessage = $derived.by(() => {
    const typed = this.text.trim();
    if (typed) return `No ${this.noun.many} match "${typed}"`;
    return this.isNarrowed ? `No ${this.noun.many} match` : undefined;
  });

  hasStages = $derived.by(() => (this.config.stages?.items.length ?? 0) > 0);

  stageOptions = $derived<{ value: string; label: string; count: number; mark: StageCount['mark'] }[]>([
    { value: ALL_STAGES, label: 'All', count: this.analysis.allCount, mark: null },
    ...this.analysis.stages.map((s) => ({ value: s.key, label: s.label, count: s.count, mark: s.mark })),
  ]);

  pressedStage = $derived(this.stage ?? ALL_STAGES);

  tickCounts = $derived<TickCount[]>(this.analysis.ticks);

  /** WHY: `offered` comes from the LOADED rows and `facetsHidden` from the server's answer, never from
   *  typing, so a dropdown cannot come and go while a person types or presses a stage. */
  facetViews = $derived<FacetView[]>(this.facetsHidden ? [] : this.analysis.facets.filter((f) => f.offered));

  setStage = (value: string) => {
    this.stage = value === ALL_STAGES ? null : value;
  };

  setTick = (key: string, on: boolean) => {
    this.ticked = { ...this.ticked, [key]: on };
  };

  setFacet = (key: string, value: string | null) => {
    this.chosen = { ...this.chosen, [key]: value };
  };

  /** WHY: a new answer (another window, another search) has other options. */
  clearFacets = () => {
    this.chosen = {};
  };

  clear = () => {
    this.text = '';
    this.stage = null;
    this.ticked = {};
    this.chosen = {};
  };

  /** WHY: null goes back to counting the loaded rows. */

  setServerTotals = (total: number | null, capped: boolean, atRestOnly = false) => {
    this.serverTotal = total;
    this.serverCapped = capped;
    this.serverTotalAtRestOnly = atRestOnly;
  };
}
