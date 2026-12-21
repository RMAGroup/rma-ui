<script lang="ts">
  import Link from './Link.svelte';
  import PersonName from '$lib/components/person/PersonName.svelte';
  import Text from './Text.svelte';
  import Badge from './Badge.svelte';
  import WebsiteLink from './WebsiteLink.svelte';
  import { DOT_SEPARATOR } from '$lib/util/separators';
  import { pairCopyText, type FieldGridRow, type FieldPair } from './fieldGrid';

  // WHY: one CSS grid, so the columns of every row align, which independent label/value rows cannot do.

  interface Props {
    columns?: 1 | 2 | 3;
    copyable?: boolean;
    rows: FieldGridRow[];
  }
  let { columns = 2, copyable, rows }: Props = $props();

  function isDivider(row: FieldGridRow): row is { divider: true } {
    return 'divider' in row && (row as { divider: true }).divider === true;
  }

  function isSection(row: FieldGridRow): row is { section: string } {
    return 'section' in row;
  }

  function pairsOf(row: FieldGridRow): FieldPair[] {
    if (isDivider(row) || isSection(row)) return [];
    return row as FieldPair[];
  }

  // WHY: a sparse row is padded to `columns` pairs so auto-flow stays aligned.
  function fillerCount(row: FieldGridRow): number {
    const pairs = pairsOf(row);
    return pairs.some((pair) => pair.full || pair.stacked) ? 0 : columns - pairs.length;
  }
</script>

<div class="field-grid field-grid--cols-{columns}">
  {#each rows as row, _i}
    {#if isDivider(row)}
      <div class="field-grid__divider"></div>
    {:else if isSection(row)}
      <div class="field-grid__section">{(row as { section: string }).section}</div>
    {:else}
      {#each pairsOf(row) as pair (pair.label)}
        {@const copy = pairCopyText(pair, copyable)}
        <span class={['field-grid__label', { 'field-grid__label--stacked': pair.stacked, 'field-grid__label--held': !!pair.labelSpace }]}>{#if pair.labelSpace}<span>{pair.label}</span><span class="field-grid__label-space">{pair.labelSpace}</span>{:else}{pair.label}{/if}</span>
        <span
          class={[
            'field-grid__value',
            { 'field-grid__value--mono': pair.mono, 'field-grid__value--full': pair.full, 'field-grid__value--stacked': pair.stacked },
          ]}
        >
          {#if pair.valueSnippet}
            {#if copy}
              <Text copyable text={copy}>{@render pair.valueSnippet()}</Text>
            {:else}
              {@render pair.valueSnippet()}
            {/if}
          {:else if pair.externalHref != null && pair.externalHref !== ''}
            {#if copy}
              <Text copyable text={copy}><WebsiteLink url={pair.externalHref} /></Text>
            {:else}
              <WebsiteLink url={pair.externalHref} />
            {/if}
          {:else if pair.person}
            {#if pair.person.name}
              <PersonName id={pair.person.id} name={pair.person.name} />{@render afterText(pair)}
            {:else}
              <span class="muted">—</span>
            {/if}
          {:else if pair.linkTo}
            {#if pair.linkText}
              <!-- WHY: the params are typed per route at FieldLinkTarget, so the cast only bridges the generic. -->
              <Link path={pair.linkTo.path} params={pair.linkTo.params as never} hash={pair.linkTo.hash} keepScroll={!!pair.linkTo.hash} text={pair.linkText} />
            {:else}
              <span class="muted">—</span>
            {/if}
          {:else if pair.value == null || pair.value === ''}
            <span class="muted">—</span>
          {:else if pair.badgeVariant}
            <Badge text={pair.value} variant={pair.badgeVariant} />{@render afterText(pair)}
          {:else if copy}
            <Text copyable text={copy}>{pair.value}</Text>{@render afterText(pair)}
          {:else}
            {pair.value}{@render afterText(pair)}
          {/if}
        </span>
      {/each}
      {#each { length: fillerCount(row) } as _, _f}
        <span class="field-grid__label field-grid__filler"></span>
        <span class="field-grid__value field-grid__filler"></span>
      {/each}
    {/if}
  {/each}
</div>

{#snippet afterText(pair: FieldPair)}
  {#if pair.after}<span class="muted">{DOT_SEPARATOR}{pair.after}</span>{/if}
{/snippet}

