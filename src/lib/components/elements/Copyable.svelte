<script lang="ts">
  import type { Snippet } from 'svelte';
  import CopyButton from '$lib/components/elements/CopyButton.svelte';

  // WHY: the button stays hidden until the value is hovered or the button is focused, so a dense view
  // stays clean. `text` is what lands on the clipboard and may differ from what shows.

  interface Props {
    text: string;
    class?: string;
    children: Snippet;
  }

  let { text, class: className, children }: Props = $props();
</script>

{#if text}
  <span class={['copy-host', className]}>
    {@render children()}
    <CopyButton {text} inline />
  </span>
{:else}
  {@render children()}
{/if}
