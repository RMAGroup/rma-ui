<script lang="ts" generics="T extends object">
  import type { DataTableColumn } from './DataTable.svelte';
  import Checkbox from '$lib/components/elements/Checkbox.svelte';
  import Button from '$lib/components/elements/Button.svelte';
  import { clickOutside } from '$lib/util/clickOutside';
  import { floatingPosition } from '$lib/util/floatingPosition';
  import { colId } from '$lib/views/dataTableColumn';

  // WHY: outside the table, fixed-position beside the gear cell: inside a header cell the fixed
  // column's sticky cells would paint over it and `.dt-scroll` would clip it. The gear's own click
  // stops propagation, so the click that opens the menu is not an outside click.

  interface Props {
    columns: DataTableColumn<T>[];
    hiddenColumns: Set<string>;
    requiredIds: ReadonlySet<string>;
    revealAllColumns: boolean;
    anchor: HTMLElement;
    ontogglecolumn: (col: DataTableColumn<T>) => void;
    ontogglerevealall: () => void;
    onclose: () => void;
  }

  let { columns, hiddenColumns, requiredIds, revealAllColumns, anchor, ontogglecolumn, ontogglerevealall, onclose }: Props =
    $props();
</script>

<div
  class="column-toggle-popover"
  use:floatingPosition={{
    referenceEl: anchor,
    placement: 'bottom-end',
    offset: 0,
    positionedClass: 'column-toggle-popover--positioned',
    fitViewportHeight: true,
    onreferencehidden: onclose,
  }}
  use:clickOutside={{ active: true, onoutside: onclose }}
>
  {#if hiddenColumns.size > 0}
    <div class="column-toggle-reveal">
      {revealAllColumns ? 'Showing all' : `${hiddenColumns.size} hidden`}
      <Button ungated type="link" onclick={ontogglerevealall}>
        · {revealAllColumns ? 'Restore my view' : 'Show all'}
      </Button>
    </div>
  {/if}
  <div class="column-toggle-list">
    {#each columns.filter((c) => !c.open) as popCol (colId(popCol))}
      {#if !requiredIds.has(colId(popCol))}
        <Checkbox
          label={popCol.label}
          checked={revealAllColumns || !hiddenColumns.has(colId(popCol))}
          onchange={() => ontogglecolumn(popCol)}
        />
      {:else}
        <span class="column-toggle-pinned">
          <Checkbox label={popCol.label} checked disabled />
        </span>
      {/if}
    {/each}
  </div>
</div>
