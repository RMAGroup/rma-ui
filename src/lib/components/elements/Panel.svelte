<script lang="ts">
  import type { Snippet } from 'svelte';
  import FormattedDate from '$lib/components/shared/FormattedDate.svelte';
  import { formatNumber } from '$lib/util/formatNumber';
  import Badge, { type BadgeVariant } from '$lib/components/elements/Badge.svelte';
  import CopyButton from '$lib/components/elements/CopyButton.svelte';
  import type { PanelCreator } from '$lib/components/elements/panelCreator';
  import PersonName from '$lib/components/person/PersonName.svelte';
  import Notice from '$lib/components/elements/Notice.svelte';
  import Button from '$lib/components/elements/Button.svelte';
  import Icon from '$lib/components/icons/Icon.svelte';
  import { providePanelDownload } from './panelDownload.svelte';
  import { NBSP } from '$lib/util/separators';

  // WHY: `labels` are status badges only; a type is plain text in the body.

  interface Props {
    title?: string;
    /** WHY: the dot stays in the heading, held to the title, so a narrow island never starts a
     *  wrapped line with it. */
    titleDot?: boolean;
    subtitle?: string;
    labels?: Array<{ text: string; variant: BadgeVariant }>;
    head?: Snippet;
    count?: number;
    copyText?: string;
    /** WHY: icon-only controls (the table toggle, download) beside the copy icon; like it, they float on an untitled panel. */
    tools?: Snippet;
    creator?: PanelCreator | null;
    created?: string | null;
    /** WHY: keep it a small Link or a small Button, so it does not blow out the header row's height. */
    trailingActions?: Snippet;
    notice?: { severity: 'alert' | 'warning' | 'fyi'; text: string };
    /** WHY: while rows are ticked, the selection bar takes the header's place. */
    bar?: Snippet;
    /** WHY: in a paired DetailLayout, a wide table keeps the whole row instead of sharing it. */
    wide?: boolean;
    children: Snippet;
  }
  let {
    title, titleDot = false, subtitle, labels, head, count, copyText, tools, creator, created, trailingActions, notice, bar, wide = false, children,
  }: Props = $props();
  const tableDownload = providePanelDownload();
  let hasHeader = $derived(
    !!(title || head || copyText || tools || tableDownload.table || creator?.name || created || subtitle || trailingActions || (labels && labels.length))
  );
  /** WHY: a panel that explains itself has no title; its tools then float at the top right instead of taking a row. */
  let toolsOnly = $derived(!(title || head || subtitle || (labels && labels.length) || trailingActions || creator?.name || created));
</script>

<section class={['panel', { 'panel--wide': wide, 'panel--tools-only': hasHeader && toolsOnly && !bar }]}>
  {#if bar}
    <div class="panel-head">{@render bar()}</div>
  {:else if hasHeader}
    <div class="panel-head">
      <div class="panel-head__lead">
        {#if title}
          <h2 class="panel-heading">
            <span class="panel-heading__text">{title}</span>{#if count !== undefined}<span class="md-count">{formatNumber(count)}</span>{/if}{#if titleDot}<span class="panel-heading__dot">{NBSP}·</span>{/if}
          </h2>
        {/if}
        {#if head}{@render head()}{/if}
        {#if labels}
          {#each labels as t (t.text)}
            <Badge text={t.text} variant={t.variant} />
          {/each}
        {/if}
        {#if subtitle}<span class="panel-subtitle">{subtitle}</span>{/if}
      </div>
      <div class="panel-head__trailing">
        {#if creator?.name || created}
          <span class="panel-head__meta">
            {#if creator?.name}<span><PersonName id={creator.id} name={creator.name} /></span>{/if}
            {#if created}<FormattedDate value={created} format="yyyy-mm-dd" />{/if}
          </span>
        {/if}
        {#if trailingActions}{@render trailingActions()}{/if}
        {#if tools}{@render tools()}{/if}
        {#if tableDownload.table}
          {@const table = tableDownload.table}
          <Button ungated size="xtra-small" iconOnly class="panel-download" title={table.title} disabled={!table.canDownload} onclick={table.download}>
            {#snippet icon()}<Icon name="download" size={14} />{/snippet}
          </Button>
        {/if}
        {#if copyText}<CopyButton text={copyText} />{/if}
      </div>
    </div>
  {/if}
  {#if notice}
    <Notice severity={notice.severity}>{notice.text}</Notice>
  {/if}
  {@render children()}
</section>
