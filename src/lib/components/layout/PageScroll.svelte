<script lang="ts">
  import type { Snippet } from 'svelte';

  // WHY: the shell's `.view-wrap` never scrolls; this region does, so a bare DataTable's sticky header
  // pins to it.

  interface Props {
    children: Snippet;
    testid?: string;
    class?: string;
  }

  let { children, testid, class: className }: Props = $props();
</script>

<div class={['view-scroll', className]} data-testid={testid}>
  {@render children()}
</div>
