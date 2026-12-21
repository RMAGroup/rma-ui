<script lang="ts" generics="T extends object">
  import type { DataTableColumn } from '$lib/components/layout/DataTable.svelte';
  import { rmaUi } from '$lib/rmaUi';

  // WHY: the cells only one app draws (configureRmaUi `components.AppDataTableCell`); with none the
  // cell is empty, and hasAppCell is false so DataTableCell never reaches here.
  interface Props {
    col: DataTableColumn<T>;
    row: T;
  }

  let { col, row }: Props = $props();
  const AppCell = $derived(rmaUi().components.AppDataTableCell);
</script>

{#if AppCell}
  <AppCell col={col as never} row={row as never} />
{/if}
