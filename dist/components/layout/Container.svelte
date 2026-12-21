<script lang="ts">
  import type { Snippet } from 'svelte';

  // WHY: rendered once around <Router/>, so every route is framed identically and a page cannot
  // misalign by forgetting a gutter class.

  interface Props {
    full_width?: boolean;
    full_height?: boolean;
    children: Snippet;
  }

  let { full_width = false, full_height = false, children }: Props = $props();
</script>

<div class="view-container" class:is-full-width={full_width} class:is-full-height={full_height}>
  {@render children()}
</div>
