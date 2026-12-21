<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Placement } from '@floating-ui/dom';
  import { tooltipPosition } from './tooltipPosition';

  // WHY: floating-ui's fixed strategy, so the tip escapes overflow-clipped ancestors. No
  // role="tooltip": the app uses no ARIA.

  interface Props {
    children: Snippet;
    tooltip?: Snippet;
    text?: string;
    placement?: Placement;
    width?: string;
    block?: boolean;
  }

  let { children, tooltip, text, placement = 'top', width = '120px', block = false }: Props = $props();

  let hasContent = $derived(!!tooltip || !!(text && text.trim()));

  let tooltipVisible = $state(false);

  // WHY: $state so the template's read inside the tooltipVisible block is tracked and
  // use:tooltipPosition sees the current element.
  let referenceEl = $state<HTMLElement | undefined>();

  function show() {
    if (hasContent) tooltipVisible = true;
  }
  function hide() {
    tooltipVisible = false;
  }
</script>

<div
  class={['tooltip-container', block && 'tooltip-container--block']}
  bind:this={referenceEl}
  onmouseenter={show}
  onmouseleave={hide}
  onfocusin={show}
  onfocusout={hide}
>
  {@render children()}
  {#if tooltipVisible && hasContent && referenceEl}
    <div class="tooltip-content" style="width: {width};" use:tooltipPosition={{ referenceEl, placement }}>
      {#if tooltip}
        {@render tooltip()}
      {:else}
        {text}
      {/if}
    </div>
  {/if}
</div>
