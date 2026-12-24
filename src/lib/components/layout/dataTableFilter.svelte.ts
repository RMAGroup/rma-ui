import { ListNarrowing } from '$lib/reactiveQueryHandlers/listNarrowing.svelte';
import { saveXlsx } from '$lib/util/xlsxFile';
import type { DataTableColumn } from './DataTable.svelte';
import { tableFileName, tableNarrowingConfig, tableSheet } from '$lib/views/dataTableCells';
import { countNumbers, widestCount, type ListCount } from '$lib/reactiveQueryHandlers/listCount';
import type { TableFilterView } from '$lib/views/tableFilterView';
import type { ListNoun } from '$lib/reactiveQueryHandlers/listNarrowing';

const ROWS = { one: 'row', many: 'rows' };

/** WHY: what the table knows about its rows: their noun, how many there are beyond `rows`, how many it draws. */
export interface RowCounting {
  noun?: ListNoun;
  total?: number;
  maxRows?: number;
  unread: boolean;
}

// WHY: the box narrows the rows the table already holds, on every keystroke, with no server call.
// Like a list page's narrowing it is not remembered: a fresh visit shows every row.
export class DataTableFilter<T extends object> implements TableFilterView {
  constructor(
    private readonly rows: () => readonly T[],
    columns: () => DataTableColumn<T>[],
    private readonly visible: () => DataTableColumn<T>[],
    private readonly name: () => string,
    private readonly counting: () => RowCounting,
  ) {
    this.narrowing = new ListNarrowing<T>(rows, tableNarrowingConfig(columns, visible), ROWS, Number.MAX_SAFE_INTEGER);
  }

  readonly narrowing: ListNarrowing<T>;
  downloading = $state(false);
  downloadError = $state('');

  private whole = $derived.by(() => Math.max(this.counting().total ?? 0, this.rows().length));
  private cap = $derived.by(() => this.counting().maxRows ?? Number.MAX_SAFE_INTEGER);

  /** WHY: a fixed list (settings) names no noun, and its size tells nobody anything until it is narrowed. */
  count = $derived.by((): ListCount | null => {
    const { noun, unread } = this.counting();
    if (unread || (!noun && !this.narrowing.isNarrowed)) return null;
    return { ...countNumbers(this.narrowing.matching.length, this.whole, this.cap), noun };
  });

  countReserve = $derived.by((): ListCount => widestCount(this.whole, this.cap, this.counting().noun));

  canDownload = $derived.by(() => !this.downloading && this.narrowing.matching.length > 0);

  downloadTitle = $derived.by(() =>
    this.downloading ? 'Preparing the file' : this.narrowing.matching.length === 0 ? 'There is nothing to download yet' : 'Download',
  );

  emptyMessage = $derived.by(() => this.narrowing.emptyMessage);

  get text(): string {
    return this.narrowing.text;
  }

  set text(value: string) {
    this.narrowing.text = value;
  }

  get isNarrowed(): boolean {
    return this.narrowing.isNarrowed;
  }

  get facetViews() {
    return this.narrowing.facetViews;
  }

  setFacet = (key: string, value: string | null) => this.narrowing.setFacet(key, value);

  clear = () => this.narrowing.clear();

  /** WHY: `ordered` is every matching row in the table's sort, not the rows drawn under `maxRows`. */
  download = async (ordered: readonly T[]) => {
    if (this.downloading || ordered.length === 0) return;
    this.downloading = true;
    this.downloadError = '';
    try {
      await saveXlsx(tableSheet(this.visible(), ordered), tableFileName(this.name()));
    } catch {
      this.downloadError = 'The file could not be made. Try again.';
    } finally {
      this.downloading = false;
    }
  };
}
