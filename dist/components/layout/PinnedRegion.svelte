<script lang="ts">
  import type { Snippet } from 'svelte';

  // WHY: children render as direct children of the strip; the `.view-pinned > .panel-notice` rule
  // depends on it.

  interface Props {
    children: Snippet;
    testid?: string;
    filterRow?: boolean;
  }

  let { children, testid, filterRow = false }: Props = $props();
</script>

<div class={['view-pinned', filterRow && 'view-pinned--filter-row']} data-testid={testid}>
  {@render children()}
</div>
