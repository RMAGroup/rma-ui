<script module lang="ts">
  import type { DateFormat } from '$lib/util/formatDate';
  import type { StatusDisplay } from '$lib/util/statusMarks';
  import type { ToneVariant } from '$lib/util/tone';
  import type { OpenRecordPath } from '$lib/components/shared/OpenRecordLink.svelte';
  import { panelDownloadAround } from '$lib/components/elements/panelDownload.svelte';
  import type { XlsxCell } from '$lib/util/xlsxFile';
  import type { AppDataTableColumn } from '$lib/views/appDataTableColumn';

  // WHY: in <script module> because an exported generic interface cannot be declared in the
  // instance <script generics=…> block.
  export interface DataTableColumn<Row extends object> extends AppDataTableColumn<Row> {
    key: keyof Row & string;
    label: string;
    /** WHY: the Download heading where `label` is shortened to keep the column narrow. */
    exportLabel?: string;
    format?: DateFormat;
    /** WHY: not routed through Link.svelte, so this route-agnostic table stays free of `AppPath`;
     *  `p(...)` at the column definition checks the route. Null renders plain text. */
    link?: (row: Row) => string | null | undefined;
    /** WHY: every column that shows a person's name uses this instead of `link`, so every name
     *  opens the person slideout. Checked before `link`; null renders plain text. */
    person?: (row: Row) => number | null | undefined;
    people?: (
      row: Row,
    ) => Array<{ id: number | null | undefined; name: string; suffix?: string; suffixVariant?: ToneVariant }>;
    peopleEmpty?: { text: string; variant?: ToneVariant };
    justify?: 'left' | 'center' | 'right';
    badges?: boolean;
    status?: boolean;
    statusDisplay?: (value: unknown) => StatusDisplay;
    sortable?: boolean;
    class?: string;
    wrapHeader?: boolean;
    headerTitle?: string;
    truncate?: number;
    /** WHY: separators belong on counts and amounts only, never on ids, years or page numbers. */
    numeric?: boolean;
    /** WHY: an amount shows a fixed number of decimals (money: 2) and still sorts as a number. */
    decimals?: number;
    /** WHY: a cell that names several records (a job's legs) links each one; null or none is blank. */
    links?: (row: Row) => ReadonlyArray<{ text: string; href: string }>;
    booleanStatus?: boolean;
    minWidth?: '10ch' | '14ch' | '18ch' | '24ch';
    copyable?: boolean;
    /** WHY: a column of a few repeated values (office, status) gets a dropdown of the values present,
     *  with counts; the object names them when the label plus "s" would read wrong. */
    choices?: boolean | { one: string; many: string };
    /** WHY: for a cell whose raw value is not its key's (a computed amount); a status or a date needs none. */
    download?: (row: Row) => XlsxCell;
    /** WHY: the row carries the formatted suffix text; compute it in the handler, not here. */
    suffix?: (row: Row) => string | null | undefined;
    /** WHY: when no column sets `required`, the first `requiredFirstColumns` non-Open columns are
     *  required; when any column sets it, the explicit set is the whole rule. The Open column is
     *  never required, and the gear shows only when some non-Open column is optional. */
    required?: boolean;
    defaultHidden?: boolean;
    /** WHY: set only when two columns share a `key` yet must toggle independently. */
    id?: string;
    /** WHY: wins over every other flag and over the table's `cell` snippet, so a table with a
     *  custom cell still draws its Open link. */
    open?: OpenRecordPath;
    /** WHY: only the first visible column can be fixed. Set it on the identity column of a page
     *  table that can outgrow its width; a slideout or panel clips sideways, so leave it off there.
     *  Keep a fixed column non-hideable. */
    fixed?: boolean;
    group?: string;
    band?: 'money';
    identifier?: boolean;
  }
</script>

<script lang="ts" generics="T extends object">
  import { untrack, type Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import EmptyState from '$lib/components/elements/EmptyState.svelte';
  import DataTableCell from './DataTableCell.svelte';
  import DataTableColumnMenu from './DataTableColumnMenu.svelte';
  import DataTableHeader from './DataTableHeader.svelte';
  import { emptyColumnIds } from '$lib/views/dataTableCells';
  import { colId, parseSavedColumns, requiredColumnIds, restoreHiddenColumns, saveColumnChoice, showsColumnToggle, tableLayout, toggleHiddenColumn, type SavedColumns, type SortDir } from '$lib/views/dataTableColumn';
  import FilterBar from './FilterBar.svelte';
  import SubmitFilterBar from './SubmitFilterBar.svelte';
  import PageScroll from './PageScroll.svelte';
  import PinnedRegion from './PinnedRegion.svelte';
  import { DataTableFilter } from './dataTableFilter.svelte';
  import type { ListNoun } from '$lib/reactiveQueryHandlers/listNarrowing';
  import type { TableFilterView, TableSource } from '$lib/views/tableFilterView';
  import { sortRows, visibleRows } from './dataTableRows';
  import Checkbox from '$lib/components/elements/Checkbox.svelte';
  import type { RowSelection } from '$lib/util/rowSelection.svelte';

  // WHY: a scoped exception to render-only. Sort direction and per-column show/hide are
  // table-local presentation with no business meaning, so this component owns and persists them
  // (`dt-sort:${name}`, `dt-cols:${name}`). `revealAllColumns` is an ephemeral peek, never saved.
  // The box, the dropdowns, the count and Download live in DataTableFilter.

  interface Props {
    columns: DataTableColumn<T>[];
    requiredFirstColumns?: number;
    rows: T[];
    rowKey?: keyof T & string;
    rowId?: (row: T) => string | number;
    allowSorting?: boolean;
    defaultSort?: { key: keyof T & string; direction: SortDir };
    /** WHY: required, so every table remembers its sort and columns and names its Download file. */
    name: string;
    /** WHY: off where a caption describes the sort or a table is a one-off preview, so `defaultSort`
     *  and every column always come back. */
    remember?: boolean;
    /** WHY: only a list page or a list in a slideout draws the bar; a table in a Panel is short, so
     *  people read its rows and it gets none. */
    filter?: boolean;
    /** WHY: names what the box matches; the words "Filter" and "Search" are never used. */
    placeholder?: string;
    /** WHY: a list page's title, drawn at the start of the bar so title, count and filters share one line. */
    title?: string;
    /** WHY: a back link to the page a list was opened from, drawn before the title. */
    before?: Snippet;
    /** WHY: the page's help button, drawn after the title on the bar. */
    help?: Snippet;
    /** WHY: the page's one primary action, last on the bar. */
    trailing?: Snippet;
    /** WHY: a page's own control on the bar that asks the server another question (a date window). */
    extra?: Snippet;
    /** WHY: a page's error about the list (it failed to load, an action on a row failed) sits in the bar. */
    notice?: string;
    /** WHY: the list failed to load, so "No rows" under its error would be untrue; an action's error keeps it. */
    loadFailed?: boolean;
    subtitle?: string;
    /** WHY: what the rows are ("customer", "customers"): the bar then always counts them. Left out on a
     *  fixed list, whose size tells nobody anything. A `list` counts its own rows. */
    noun?: ListNoun;
    /** WHY: how many there are when the server sent only the first of them. */
    total?: number;
    /** WHY: the table fills a side panel, so its bar is the panel's header and closes it. */
    onclose?: () => void;
    /** WHY: the list's handler owns the box, the choices, the sort and Download (a list too big for
     *  the browser goes to the server), and `rows` is ignored for `list.rows`. */
    list?: TableSource<T>;
    /** WHY: the table is the page's body, so it draws the page's one scroller under its own bar
     *  and the box, the count and Download stay in reach while the rows scroll. */
    pageBody?: boolean;
    /** WHY: a page's line about the whole list (a definition, a row of role toggles) stays under its
     *  bar while the rows scroll; drawn only with `pageBody`. */
    pinned?: Snippet;
    empty?: string;
    loading?: boolean;
    cell?: Snippet<[column: DataTableColumn<T>, value: unknown, row: T]>;
    actions?: Snippet<[row: T]>;
    /** WHY: for a table whose rows people come to open: the buttons stay in view when the table is
     *  wider than its panel. */
    actionsFirst?: boolean;
    /** WHY: DataTable holds no expanded-row state: which row is expanded can gate a domain action,
     *  so the host derives `isExpanded` and passes it with `detail`. */
    detail?: Snippet<[row: T]>;
    isExpanded?: (row: T) => boolean;
    /** WHY: the caption is pinned chrome outside the scroll region; a plain `<p>` above a bare
     *  DataTable scrolls away on the first scroll. With `pageBody` it sits under the bar. */
    caption?: string;
    /** WHY: inside `<Panel>` (no flex height chain) a caption alone resolves to auto height, so
     *  `.dt-scroll` never scrolls and the sticky header loses its pin. Set this whenever the table
     *  sits in a Panel, with or without `caption`. */
    captionMaxHeight?: 'sm' | 'md' | 'lg';
    rowAttrs?: (row: T) => HTMLAttributes<HTMLTableRowElement>;
    onrowclick?: (row: T) => void;
    /** WHY: the cut comes after sorting, so a sort still reaches every row, and counts, filters and
     *  Download stay true because every row is still held. The list header's count tells the cut. */
    maxRows?: number;
    waiting?: boolean;
    /** WHY: rows can be ticked for a selection bar; ticks are keyed by `rowKey` or `rowId`. */
    selection?: RowSelection<string | number>;
    /** WHY: names a row's tick for a screen reader ("Select line 3"). */
    selectLabel?: (row: T) => string;
    /** WHY: on a record page a column nobody filled only takes width from the filled ones, so it is
     *  left out; the column menu still lists it, and showing it lasts until the page is left. */
    hideEmptyColumns?: boolean;
  }

  let {
    columns,
    requiredFirstColumns = 1,
    rows = [],
    rowKey,
    rowId,
    allowSorting = true,
    defaultSort,
    name,
    remember = true,
    filter = false,
    placeholder = 'Text in any column',
    title,
    before,
    help,
    trailing,
    extra,
    notice,
    loadFailed = false,
    subtitle,
    noun,
    total,
    onclose,
    list,
    pageBody = false,
    pinned,
    empty = 'No data',
    loading = false,
    cell,
    actions,
    actionsFirst = false,
    detail,
    isExpanded,
    caption,
    captionMaxHeight,
    rowAttrs,
    onrowclick,
    maxRows,
    waiting = false,
    selection,
    selectLabel,
    hideEmptyColumns = false,
  }: Props = $props();

  const identity = (row: T, i: number): string | number =>
    rowId ? rowId(row) : rowKey ? (row[rowKey] as string | number) : i;

  type SortState = { key: keyof T & string; direction: SortDir };

  function loadPersisted(): SortState | null {
    if (!remember || !name || typeof localStorage === 'undefined') return null;
    try {
      const raw = localStorage.getItem(`dt-sort:${name}`);
      return raw ? (JSON.parse(raw) as SortState) : null;
    } catch {
      return null;
    }
  }

  // WHY: a column can stop being sortable after someone sorted by it, and a server list then answers an error on every visit.
  function rememberedSort(): SortState | null {
    const saved = loadPersisted();
    const column = columns.find((col) => col.key === saved?.key);
    return column && isSortable(column) ? saved : null;
  }

  const isSortable = (col: DataTableColumn<T>) => !col.open && (col.sortable ?? allowSorting);

  const initial = rememberedSort() ?? defaultSort ?? null;
  let sortKey = $state<(keyof T & string) | null>(initial?.key ?? null);
  let sortDir = $state<SortDir>(initial?.direction ?? 'asc');

  function handleRowClick(event: MouseEvent, row: T) {
    if ((event.target as Element).closest('a, button, input, label, select')) return;
    onrowclick?.(row);
  }

  function toggleSort(col: DataTableColumn<T>) {
    if (!isSortable(col)) return;
    if (sortKey === col.key) {
      sortDir = sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      sortKey = col.key;
      sortDir = 'asc';
    }
    list?.sortBy(sortKey, sortDir === 'desc');
    if (remember && name && typeof localStorage !== 'undefined') {
      localStorage.setItem(
        `dt-sort:${name}`,
        JSON.stringify({ key: sortKey, direction: sortDir }),
      );
    }
  }

  // WHY: a $derived, not a one-shot function, so a `columns` prop swap re-validates; it doubles as
  // the duplicate-id guard.
  const requiredIds = $derived(requiredColumnIds(columns, requiredFirstColumns));
  const hasToggleableColumns = $derived.by(() => {
    const seen = new Set<string>();
    for (const col of columns) {
      const id = colId(col);
      if (seen.has(id)) {
        throw new Error(
          `DataTable${name ? ` "${name}"` : ''}: duplicate column id "${id}" — set a distinct \`id\` on one of the columns sharing this key.`,
        );
      }
      seen.add(id);
    }
    return showsColumnToggle(columns, requiredIds);
  });

  /** WHY: not pruned: a table that swaps column sets under one `name` keeps the other set's ids. */
  function loadSavedHidden(): SavedColumns | null {
    if (!remember || !name || typeof localStorage === 'undefined') return null;
    try {
      const saved = parseSavedColumns(localStorage.getItem(`dt-cols:${name}`));
      if (saved !== 'invalid') return saved;
      localStorage.removeItem(`dt-cols:${name}`);
    } catch {
      try {
        localStorage.removeItem(`dt-cols:${name}`);
      } catch {
        /* WHY: storage may be full or blocked; the choice just goes unsaved. */
      }
    }
    return null;
  }

  let savedHidden = $state<SavedColumns | null>(loadSavedHidden());
  const hiddenColumns = $derived(restoreHiddenColumns(columns, savedHidden?.hidden ?? null, requiredIds, savedHidden ? savedHidden.known : undefined));
  let showColumnToggle = $state(false);
  let gearCell = $state<HTMLElement | undefined>();
  let revealAllColumns = $state(false);

  const emptyIds = $derived(hideEmptyColumns && !list ? emptyColumnIds(columns, rows, requiredIds) : new Set<string>());
  let shownEmpty = $state<ReadonlySet<string>>(new Set());
  const hiddenNow = $derived(new Set([...hiddenColumns, ...[...emptyIds].filter((id) => !shownEmpty.has(id))]));

  const visibleColumns = $derived(
    columns.filter((c) => revealAllColumns || !hiddenNow.has(colId(c))),
  );
  const layout = $derived(tableLayout(visibleColumns));

  function toggleEmptyColumn(id: string) {
    const next = new Set(shownEmpty);
    if (!next.delete(id)) next.add(id);
    shownEmpty = next;
  }

  function toggleColumn(col: DataTableColumn<T>) {
    const id = colId(col);
    if (emptyIds.has(id) && !hiddenColumns.has(id) && !revealAllColumns) {
      toggleEmptyColumn(id);
      return;
    }
    const next = toggleHiddenColumn(requiredIds, hiddenColumns, col, revealAllColumns);
    if (!next) return;
    revealAllColumns = false;
    savedHidden = saveColumnChoice(columns, requiredIds, savedHidden, next);
    if (remember && name && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(`dt-cols:${name}`, JSON.stringify(savedHidden));
      } catch {
        /* WHY: storage may be full or blocked; the choice just goes unsaved. */
      }
    }
  }

  function toggleColumnMenu(e: MouseEvent) {
    e.stopPropagation();
    showColumnToggle = !showColumnToggle;
  }

  function toggleRevealAll() {
    revealAllColumns = !revealAllColumns;
  }

  // WHY: closes on click outside only, no Escape; Combobox's close-on-blur does not carry over to
  // a button trigger.
  function closeColumnMenu() {
    showColumnToggle = false;
  }

  const colCount = $derived(
    visibleColumns.length + (selection ? 1 : 0) + (actions ? 1 : 0) + (hasToggleableColumns ? 1 : 0),
  );

  const tableFilter = new DataTableFilter<T>(() => rows, () => columns, () => visibleColumns, () => name, () => ({
    noun, total, maxRows, unread: loading || (!!loadFailed && rows.length === 0),
  }));
  untrack(() => list)?.useSort(initial?.key ?? null, initial?.direction === 'desc');
  untrack(() => list)?.useColumns?.(() => visibleColumns);
  const toolbar: TableFilterView = $derived(list ?? tableFilter);

  const panel = panelDownloadAround();
  // effect: reviewed - offers this table's download to its panel; the offer and its take-back never read what they write
  $effect(() => {
    if (!panel || filter || list) return;
    return panel.offer({
      download,
      get canDownload() {
        return tableFilter.canDownload;
      },
      get title() {
        return tableFilter.downloadError || tableFilter.downloadTitle;
      },
    });
  });
  const source = $derived(filter ? tableFilter.narrowing.matching : rows);
  // WHY: a handler's list arrives sorted and cut to the cap, so it is drawn as it comes.
  const shown = $derived(list ? list.rows : visibleRows(source, sortKey, sortDir, maxRows));
  const emptyText = $derived(toolbar.emptyMessage || empty);
  const isLoading = $derived(loading || (!!list && !list.ready && list.loading));
  const isWaiting = $derived(waiting || (!!list && list.ready && list.loading));

  const selectableIds = $derived(rows.map((row, i) => identity(row, i)));

  function download() {
    if (list) void list.downloadAll(visibleColumns, name);
    else void tableFilter.download(sortRows(source, sortKey, sortDir));
  }
</script>

{#snippet actionsCell(row: T)}
  {#if actions}<td class="dt-actions">{@render actions(row)}</td>{/if}
{/snippet}

{#snippet tableMarkup()}
<table class={['data-table', layout.groups && 'dt-has-groups', isWaiting && 'dt-waiting']}>
  <DataTableHeader
    {visibleColumns}
    {layout}
    {sortKey}
    {sortDir}
    {isSortable}
    hasActions={!!actions}
    {actionsFirst}
    {hasToggleableColumns}
    hiddenColumns={hiddenNow}
    selectAll={selection ? { checked: selection.allOf(selectableIds), onchange: (on: boolean) => selection.setAll(selectableIds, on) } : undefined}
    bind:gearCell
    onsort={toggleSort}
    ontogglecolumnmenu={toggleColumnMenu}
  />
  <tbody>
    {#if isLoading}
      <tr><td class="dt-state" colspan={colCount}>Loading…</td></tr>
    {:else if shown.length === 0}
      <tr><td class="dt-state" colspan={colCount}>{#if !loadFailed}<EmptyState message={emptyText} />{/if}</td></tr>
    {:else}
      {#each shown as row, i (identity(row, i))}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <tr
          {...rowAttrs?.(row)}
          class:dt-row-clickable={!!onrowclick}
          onclick={onrowclick ? (event) => handleRowClick(event, row) : undefined}
          class:dt-row--ticked={selection?.has(identity(row, i))}
        >
          {#if selection}
            <td class="dt-tick">
              <Checkbox
                checked={selection.has(identity(row, i))}
                ariaLabel={selectLabel?.(row) ?? 'Select row'}
                testid={`dt-${name}-tick-${identity(row, i)}`}
                onchange={(on) => selection.toggle(identity(row, i), on)}
              />
            </td>
          {/if}
          {#if actionsFirst}{@render actionsCell(row)}{/if}
          {#each visibleColumns as col (colId(col))}
            <DataTableCell {col} {row} {cell} place={layout.places.get(colId(col))} />
          {/each}
          {#if !actionsFirst}{@render actionsCell(row)}{/if}
          {#if hasToggleableColumns}<td class="column-toggle-td"></td>{/if}
        </tr>
        {#if detail && isExpanded?.(row)}
          <tr class="dt-detail-row">
            <td colspan={colCount}>{@render detail(row)}</td>
          </tr>
        {/if}
      {/each}
    {/if}
  </tbody>
</table>
{/snippet}

{#if filter && toolbar.submitFilter}
  <SubmitFilterBar filter={toolbar} submit={toolbar.submitFilter} testid={`dt-${name}`} {title} {before} {help} {trailing} {notice} {placeholder} ondownload={download} pageFilter={pageBody} />
{:else if filter}
  <FilterBar filter={toolbar} testid={`dt-${name}`} {title} {before} {help} {trailing} {extra} {subtitle} {notice} {onclose} {placeholder} ondownload={download} pageFilter={pageBody} />
{/if}

{#if pageBody}
  {#if pinned}{@render pinned()}{/if}
  {#if caption}<PinnedRegion><p class="muted dt-caption">{caption}</p></PinnedRegion>{/if}
  <PageScroll testid={`dt-${name}-body`}>{@render tableMarkup()}</PageScroll>
{:else if caption || captionMaxHeight}
  <div class="dt-caption-group {captionMaxHeight ? `dt-caption-group--${captionMaxHeight}` : ''}">
    {#if caption}<p class="muted dt-caption">{caption}</p>{/if}
    <div class="dt-scroll">{@render tableMarkup()}</div>
  </div>
{:else if panel}
  <div class="dt-in-panel">{@render tableMarkup()}</div>
{:else}
  {@render tableMarkup()}
{/if}

{#if showColumnToggle && gearCell}
  <DataTableColumnMenu
    {columns}
    hiddenColumns={hiddenNow}
    {requiredIds}
    {revealAllColumns}
    anchor={gearCell}
    ontogglecolumn={toggleColumn}
    ontogglerevealall={toggleRevealAll}
    onclose={closeColumnMenu}
  />
{/if}
