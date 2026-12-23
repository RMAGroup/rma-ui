<script lang="ts" generics="T extends object">
  import type { DataTableColumn } from './DataTable.svelte';
  import Button from '$lib/components/elements/Button.svelte';
  import Checkbox from '$lib/components/elements/Checkbox.svelte';
  import { colId, groupHeadClass, headerClass, type GroupSpan, type SortDir, type TableLayout } from '$lib/views/dataTableColumn';

  // WHY: holds no state: DataTable owns sort and show/hide (its scoped exception to render-only) and
  // passes them down with the callbacks that change them.

  interface Props {
    visibleColumns: DataTableColumn<T>[];
    layout: TableLayout;
    sortKey: (keyof T & string) | null;
    sortDir: SortDir;
    isSortable: (col: DataTableColumn<T>) => boolean;
    hasActions: boolean;
    actionsFirst: boolean;
    hasToggleableColumns: boolean;
    hiddenColumns: Set<string>;
    gearCell?: HTMLElement;
    selectAll?: { checked: boolean; onchange: (on: boolean) => void };
    onsort: (col: DataTableColumn<T>) => void;
    ontogglecolumnmenu: (e: MouseEvent) => void;
  }

  let {
    visibleColumns,
    layout,
    sortKey,
    sortDir,
    isSortable,
    hasActions,
    actionsFirst,
    hasToggleableColumns,
    hiddenColumns,
    gearCell = $bindable(),
    selectAll,
    onsort,
    ontogglecolumnmenu,
  }: Props = $props();

  const ariaSort = (col: DataTableColumn<T>): 'ascending' | 'descending' | 'none' =>
    sortKey === col.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none';
</script>

<thead>
  {#if layout.groups}{@render groupRow(layout.groups)}{/if}
  {@render columnRow()}
</thead>

{#snippet groupRow(groups: GroupSpan[])}
  <tr class="dt-group-row">
    {#if selectAll}<th></th>{/if}
    {#if hasActions && actionsFirst}<th></th>{/if}
    {#each groups as span (span.key)}
      <th colspan={span.colspan} class={groupHeadClass(span, layout.groupStarts)}>{span.label ?? ''}</th>
    {/each}
    {#if hasActions && !actionsFirst}<th></th>{/if}
    {#if hasToggleableColumns}<th></th>{/if}
  </tr>
{/snippet}

{#snippet columnRow()}
  <tr>
    {#if selectAll}
      <th class="dt-tick-head">
        <Checkbox checked={selectAll.checked} ariaLabel="Select every row" onchange={selectAll.onchange} />
      </th>
    {/if}
    {#if hasActions && actionsFirst}<th aria-hidden="true"></th>{/if}
    {#each visibleColumns as col (colId(col))}
      {@render columnHead(col)}
    {/each}
    {#if hasActions && !actionsFirst}<th aria-hidden="true"></th>{/if}
    {#if hasToggleableColumns}{@render gear()}{/if}
  </tr>
{/snippet}

{#snippet columnHead(col: DataTableColumn<T>)}
  <th
    style:text-align={col.justify}
    title={col.headerTitle}
    aria-sort={isSortable(col) ? ariaSort(col) : undefined}
    class={headerClass(col, layout.places.get(colId(col)))}
  >
    {#if isSortable(col)}
      <!-- button-size: own-class - the sort header is sized by .dt-sort -->
      <Button ungated class="dt-sort" onclick={() => onsort(col)}>
        <span>{col.label}</span>
        <span class="dt-sort-ind">{sortKey === col.key ? (sortDir === 'asc' ? '▲' : '▼') : ''}</span>
      </Button>
    {:else}
      {col.label}
    {/if}
  </th>
{/snippet}

{#snippet gear()}
  <th class="column-toggle-th" bind:this={gearCell}>
    <!-- button-size: own-class - the column menu toggle is sized by .column-toggle-btn -->
    <Button ungated class="column-toggle-btn" title="Choose visible columns" onclick={ontogglecolumnmenu}>
      ⚙
      {#if hiddenColumns.size > 0}
        <span
          class="column-toggle-badge"
          title={`${hiddenColumns.size} column${hiddenColumns.size === 1 ? '' : 's'} hidden`}
          >{hiddenColumns.size}</span
        >
      {/if}
    </Button>
  </th>
{/snippet}
