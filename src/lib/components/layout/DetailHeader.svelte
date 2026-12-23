<script lang="ts">
  import type { Snippet } from 'svelte';
  import Button from '$lib/components/elements/Button.svelte';
  import { reportOverflow } from '$lib/util/reportOverflow';
  import { documentTitle, detailTabTitle } from '$lib/util/documentTitle';
  import { joinWithDots } from '$lib/util/separators';
  import { rmaUi, type ResolvedAppPath } from '$lib/rmaUi';
  import Icon from '$lib/components/icons/Icon.svelte';
  import Link from '$lib/components/elements/Link.svelte';
  import { detailKindInfo, type DetailKind } from './detailKinds';
  import { detailHeaderDescriptionHandler as descriptionState } from './detailHeaderDescriptionHandler.svelte';
  import ToolbarActions, { type ToolbarActionsArg } from '$lib/components/layout/ToolbarActions.svelte';
  import ActionReasons from '$lib/components/elements/ActionReasons.svelte';

  // WHY: one header for every detail page, so the title, the lines under it and the action row
  // cannot drift. Each group snippet renders twice through ToolbarActions, inline (`menu` false)
  // and in the phone's More menu (`menu` true), so it takes the ToolbarActions contract.

  interface Props {
    kind: DetailKind;
    kindDetail?: string;
    /** WHY: on a one-line header the record's number links to its list, so the page needs no back link. */
    kindPath?: ResolvedAppPath;
    title: string;
    subtitle?: string;
    description?: string;
    line?: Snippet;
    lead?: Snippet;
    groups?: Snippet<[ToolbarActionsArg]>[];
    extra?: Snippet<[ToolbarActionsArg]>;
    /** WHY: at most one or two, and never an action (naming-actions-and-pages). */
    related?: Snippet;
    back?: Snippet;
    hint?: string | null;
    /** WHY: why a drawn button is off, from the server's answer, as page text under the buttons (ActionReasons). */
    reasons?: readonly string[];
    testid?: string;
    titleTestid?: string;
    /** WHY: the record's number before the title and the subtitle after the lead, on one line, so
     *  the page keeps its height for the record. */
    oneLine?: boolean;
  }

  let { kind, kindDetail, kindPath, title, subtitle, description, line, lead, groups = [], extra, related, back, hint, reasons = [], testid, titleTestid, oneLine = false }: Props = $props();

  const kindInfo = $derived(detailKindInfo(kind));
</script>

<div
  class={['detail-header', { 'detail-header--one-line': oneLine }]}
  data-testid={testid}
  use:documentTitle={{
    title: detailTabTitle(kindInfo.label, kindDetail, title, rmaUi().app.title()),
    fallback: rmaUi().app.title(),
  }}
>
  <div class="detail-header__lead">
    {#if !oneLine}
      <p class="detail-header__kind" data-testid={testid ? `${testid}-kind` : undefined}>
        <Icon name={kindInfo.icon} size={13} />
        <span>{kindDetail ? joinWithDots([kindInfo.label, kindDetail]) : kindInfo.label}</span>
      </p>
    {/if}
    <div class="detail-header__title-row">
      {#if oneLine}
        <span class="detail-header__code" data-testid={testid ? `${testid}-kind` : undefined}>
          <Icon name={kindInfo.icon} size={13} />
          {#if kindDetail}<span>{kindInfo.label}</span>{/if}
          {#if kindPath}
            <Link path={kindPath} class="detail-header__code-link" title="All {kindInfo.label.toLowerCase().replace(/y$/, 'ie')}s">{kindDetail ?? kindInfo.label}</Link>
          {:else}
            <span>{kindDetail ?? kindInfo.label}</span>
          {/if}
        </span>
      {/if}
      <h1 class="detail-header__title" data-testid={titleTestid}>{title}</h1>
      {#if lead}{@render lead()}{/if}
      {#if oneLine && subtitle}<span class="detail-header__subtitle">{subtitle}</span>{/if}
    </div>
    {#if description}
      <p
        class={['detail-header__description', { 'detail-header__description--open': descriptionState.isOpen(description) }]}
        use:reportOverflow={(over) => descriptionState.reportOverflow(description, over)}
      >{description}</p>
      {#if descriptionState.needsToggle(description)}
        <!-- WHY: outside the clamped paragraph, so the clamp cannot cut it off. -->
        <Button ungated type="link" size="small" class="detail-header__more" onclick={() => descriptionState.toggle(description)}>
          {descriptionState.isOpen(description) ? 'Less' : 'More'}
        </Button>
      {/if}
    {/if}
    {#if line}
      <p class="detail-header__subtitle detail-header__subtitle--ink">{@render line()}</p>
    {:else if subtitle && !oneLine}
      <p class="detail-header__subtitle">{subtitle}</p>
    {/if}
  </div>
  <div class="detail-header__actions">
    <ToolbarActions actions={allActions} {hint} {related} {back} />
    <ActionReasons {reasons} testid={testid ? `${testid}-reasons` : undefined} />
  </div>
</div>

{#snippet allActions(arg: ToolbarActionsArg)}
  {#each groups as group, i (i)}
    <div class="detail-header__group">{@render group(arg)}</div>
  {/each}
  {#if extra}<div class="detail-header__group">{@render extra(arg)}</div>{/if}
{/snippet}
