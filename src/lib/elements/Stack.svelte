<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    gap?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    children: Snippet;
  }
  let { gap = 'lg', children }: Props = $props();
</script>

<div class="stack stack-{gap}">{@render children()}</div>
