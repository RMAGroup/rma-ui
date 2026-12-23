<script lang="ts">
  import type { Snippet } from 'svelte';
  import Button from '$lib/components/elements/Button.svelte';
  import Panel from '$lib/components/elements/Panel.svelte';
  import Icon from '$lib/components/icons/Icon.svelte';

  // WHY: a record page's facts, pinned under its header and above its tabs. Untitled, because the
  // header already names the record; on a phone or a short window it folds to one summary line until opened.

  interface Props {
    summary: string;
    open: boolean;
    ontoggle: () => void;
    copyText?: string;
    testid: string;
    /** WHY: false where the page brings its own Panel (a title, a label, a notice); it must be the child itself, so it folds. */
    framed?: boolean;
    children: Snippet;
  }

  let { summary, open, ontoggle, copyText, testid, framed = true, children }: Props = $props();
</script>

<div class={['record-overview', { 'record-overview--open': open }]} data-testid={testid}>
  <Button ungated type="link" class="record-overview__fold" testid={`${testid}-fold`} onclick={ontoggle}>
    {summary}
    {#snippet icon()}<Icon name={open ? 'chevron-down' : 'chevron-right'} size={14} />{/snippet}
  </Button>
  {#if framed}
    <Panel {copyText}>
      {@render children()}
    </Panel>
  {:else}
    {@render children()}
  {/if}
</div>
