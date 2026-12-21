import { ListNarrowing } from '../../reactiveQueryHandlers/listNarrowing.svelte';
import { formatNumber } from '../../util/formatNumber';
import { saveXlsx } from '../../util/xlsxFile';
import { tableFileName, tableNarrowingConfig, tableSheet } from '../../views/dataTableCells';
const ROWS = { one: 'row', many: 'rows' };
// WHY: the box narrows the rows the table already holds, on every keystroke, with no server call.
// Like a list page's narrowing it is not remembered: a fresh visit shows every row.
export class DataTableFilter {
    rows;
    visible;
    name;
    constructor(rows, columns, visible, name) {
        this.rows = rows;
        this.visible = visible;
        this.name = name;
        this.narrowing = new ListNarrowing(rows, tableNarrowingConfig(columns, visible), ROWS, Number.MAX_SAFE_INTEGER);
    }
    narrowing;
    downloading = $state(false);
    downloadError = $state('');
    /** WHY: Autoline's habit: the count appears only while it says something the rows do not. */
    countText = $derived.by(() => this.narrowing.isNarrowed ? `${formatNumber(this.narrowing.matching.length)} of ${formatNumber(this.rows().length)}` : '');
    countReserve = $derived.by(() => `${formatNumber(this.rows().length)} of ${formatNumber(this.rows().length)}`);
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
