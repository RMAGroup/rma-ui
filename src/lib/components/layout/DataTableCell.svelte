<script lang="ts" generics="T extends object">
  import type { Snippet } from 'svelte';
  import type { DataTableColumn } from './DataTable.svelte';
  import FormattedDate from '$lib/components/shared/FormattedDate.svelte';
  import PersonName from '$lib/components/person/PersonName.svelte';
  import OpenRecordLink from '$lib/components/shared/OpenRecordLink.svelte';
  import AppDataTableCell from '$lib/components/shared/AppDataTableCell.svelte';
  import RoleBadge from '$lib/components/elements/RoleBadge.svelte';
  import StatusMark from '$lib/components/elements/StatusMark.svelte';
  import StatusText from '$lib/components/elements/StatusText.svelte';
  import Text from '$lib/components/elements/Text.svelte';
  import { activeStatusDisplay } from '$lib/util/activeStatusDisplay';
  import { truncateText } from '$lib/util/formatDate';
  import { formatNumber } from '$lib/util/formatNumber';
  import { badgeTokens, cellClass, pinnedTitle, truncateLimit, type ColumnPlace } from '$lib/views/dataTableColumn';
  import { cellText, clipsCell } from '$lib/views/dataTableCells';
  import { hasAppCell, tableNamesShort } from '$lib/views/appDataTableColumn';

  interface Props {
    col: DataTableColumn<T>;
    row: T;
    place?: ColumnPlace;
    /** WHY: a `person` / `people` column ignores it, so a name never skips the person slideout. */
    cell?: Snippet<[column: DataTableColumn<T>, value: unknown, row: T]>;
  }

  let { col, row, cell, place }: Props = $props();

  const clips = $derived(!cell && clipsCell(col));
  const isAmount = $derived(col.numeric && typeof row[col.key] === 'number');
</script>

{#snippet plainValue()}
  {isAmount ? formatNumber(row[col.key] as number, col.decimals) : (row[col.key] ?? '')}
{/snippet}

<td
  style:text-align={col.justify}
  class={[cellClass(col, place), clips && 'dt-clip']}
  title={clips ? cellText(col, row) || undefined : pinnedTitle(col, place, row[col.key])}
>
  {#if col.open}
    {@const id = row[col.key]}
    {#if typeof id === 'number'}<OpenRecordLink path={col.open} {id} />{/if}
  {:else if col.people}
    {@const people = col.people(row)}
    {#if people.length === 0 && col.peopleEmpty}
      <StatusText message={col.peopleEmpty.text} variant={col.peopleEmpty.variant ?? 'muted'} />
    {/if}
    {#each people as item, i (`${item.id ?? ''}|${item.name}`)}
      {#if i > 0}{', '}{/if}<PersonName id={item.id} name={item.name} short={tableNamesShort()} />
      {#if item.suffix}
        <StatusText message={`(${item.suffix})`} variant={item.suffixVariant ?? 'muted'} />
      {/if}
    {/each}
  {:else if col.links}
    {#each col.links(row) as item, i (item.href)}
      {#if i > 0}{', '}{/if}<a class="link" href={item.href}>{item.text}</a>
    {/each}
  {:else if col.person}
    <PersonName id={col.person(row)} name={String(row[col.key] ?? '')} truncate={col.truncate} short={tableNamesShort()} />
  {:else if cell}
    {@render cell(col, row[col.key], row)}
  {:else if col.status}
    {@const display = col.statusDisplay
      ? col.statusDisplay(row[col.key])
      : { label: String(row[col.key] ?? ''), mark: 'off' as const }}
    <StatusMark label={display.label} mark={display.mark} />
  {:else if hasAppCell(col)}
    <AppDataTableCell {col} {row} />
  {:else if col.badges}
    <div class="dt-badges">
      {#each badgeTokens(row[col.key]) as token (token)}
        <RoleBadge name={token} />
      {/each}
    </div>
  {:else if col.link}
    {@const href = col.link(row)}
    {#if href}
      <a class="link" href={href}>
        {#if truncateLimit(col)}
          {@const t = truncateText(row[col.key], truncateLimit(col) ?? 0)}
          <span title={t.clipped ? String(row[col.key]) : undefined}>{t.display}</span>
        {:else if col.format}
          <FormattedDate value={row[col.key] as string | null} format={col.format} />
        {:else}
          {@render plainValue()}
        {/if}
      </a>
    {:else if truncateLimit(col)}
      {@const t = truncateText(row[col.key], truncateLimit(col) ?? 0)}
      <span title={t.clipped ? String(row[col.key]) : undefined}>{t.display}</span>
    {:else if col.format}
      <FormattedDate value={row[col.key] as string | null} format={col.format} />
    {:else}
      {@render plainValue()}
    {/if}
    <!-- WHY: the suffix renders after the link or the text either way, since only some rows resolve an href. -->
    {#if col.suffix}
      {@const s = col.suffix(row)}
      {#if s}<span class="dt-cell-suffix">{s}</span>{/if}
    {/if}
  {:else if col.copyable}
    <Text text={String(row[col.key] ?? '')} copyable />
  {:else if col.format}
    <FormattedDate value={row[col.key] as string | null} format={col.format} />
  {:else if truncateLimit(col)}
    {@const t = truncateText(row[col.key], truncateLimit(col) ?? 0)}
    <span title={t.clipped ? String(row[col.key]) : undefined}>{t.display}</span>
  {:else if isAmount}
    {@render plainValue()}
  {:else if col.booleanStatus}
    {@const display = activeStatusDisplay(row[col.key] as boolean | null | undefined)}
    <StatusMark label={display.label} mark={display.mark} />
  {:else if col.suffix}
    {@const s = col.suffix(row)}
    {row[col.key] ?? ''}{#if s}<span class="dt-cell-suffix">{s}</span>{/if}
  {:else}
    {row[col.key] ?? ''}
  {/if}
</td>
