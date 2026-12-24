import { ListNarrowing } from '../../reactiveQueryHandlers/listNarrowing.svelte';
import { saveXlsx } from '../../util/xlsxFile';
import { tableFileName, tableNarrowingConfig, tableSheet } from '../../views/dataTableCells';
import { countNumbers, widestCount } from '../../reactiveQueryHandlers/listCount';
const ROWS = { one: 'row', many: 'rows' };
// WHY: the box narrows the rows the table already holds, on every keystroke, with no server call.
// Like a list page's narrowing it is not remembered: a fresh visit shows every row.
export class DataTableFilter {
    rows;
    visible;
    name;
    counting;
    constructor(rows, columns, visible, name, counting) {
        this.rows = rows;
        this.visible = visible;
        this.name = name;
        this.counting = counting;
        this.narrowing = new ListNarrowing(rows, tableNarrowingConfig(columns, visible), ROWS, Number.MAX_SAFE_INTEGER);
    }
    narrowing;
    downloading = $state(false);
    downloadError = $state('');
    whole = $derived.by(() => Math.max(this.counting().total ?? 0, this.rows().length));
    cap = $derived.by(() => this.counting().maxRows ?? Number.MAX_SAFE_INTEGER);
    /** WHY: a fixed list (settings) names no noun, and its size tells nobody anything until it is narrowed. */
    count = $derived.by(() => {
        const { noun, unread } = this.counting();
        if (unread || (!noun && !this.narrowing.isNarrowed))
            return null;
        return { ...countNumbers(this.narrowing.matching.length, this.whole, this.cap), noun };
    });
    countReserve = $derived.by(() => widestCount(this.whole, this.cap, this.counting().noun));
    canDownload = $derived.by(() => !this.downloading && this.narrowing.matching.length > 0);
    downloadTitle = $derived.by(() => this.downloading ? 'Preparing the file' : this.narrowing.matching.length === 0 ? 'There is nothing to download yet' : 'Download');
    emptyMessage = $derived.by(() => this.narrowing.emptyMessage);
    get text() {
        return this.narrowing.text;
    }
    set text(value) {
        this.narrowing.text = value;
    }
    get isNarrowed() {
        return this.narrowing.isNarrowed;
    }
    get facetViews() {
        return this.narrowing.facetViews;
    }
    setFacet = (key, value) => this.narrowing.setFacet(key, value);
    clear = () => this.narrowing.clear();
    /** WHY: `ordered` is every matching row in the table's sort, not the rows drawn under `maxRows`. */
    download = async (ordered) => {
        if (this.downloading || ordered.length === 0)
            return;
        this.downloading = true;
        this.downloadError = '';
        try {
            await saveXlsx(tableSheet(this.visible(), ordered), tableFileName(this.name()));
        }
        catch {
            this.downloadError = 'The file could not be made. Try again.';
        }
        finally {
            this.downloading = false;
        }
    };
}
