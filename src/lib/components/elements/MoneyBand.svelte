<script lang="ts">
  import type { Snippet } from 'svelte';
  import CopyButton from '$lib/components/elements/CopyButton.svelte';

  // WHY: "check this carefully" is a place on the page, not a colour on every field. It bleeds to the
  // island's edges, so it lives directly inside a Panel.

  interface Props {
    title: string;
    copyText?: string;
    tools?: Snippet;
    children: Snippet;
  }

  let { title, copyText, tools, children }: Props = $props();
</script>

<div class="money-band">
  <div class="money-band__head">
    <h3 class="money-band__title">{title}</h3>
    {#if tools || copyText}
      <div class="money-band__tools">
        {@render tools?.()}
        {#if copyText}<CopyButton text={copyText} />{/if}
      </div>
    {/if}
  </div>
  {@render children()}
</div>
