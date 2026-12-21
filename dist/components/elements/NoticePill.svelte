<script lang="ts">
  import type { Snippet } from 'svelte';

  // WHY: tinted, because a tint belongs on a notice or a badge, never on a button.

  interface Props {
    variant?: 'warning' | 'danger';
    testid?: string;
    children: Snippet;
  }

  let { variant = 'warning', testid, children }: Props = $props();
</script>

<span class="notice-pill notice-pill--{variant}" data-testid={testid}>{@render children()}</span>
