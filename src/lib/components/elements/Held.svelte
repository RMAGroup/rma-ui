<script lang="ts">
  import type { Snippet } from 'svelte';

  // WHY: held lines keep their room but are hidden, so nothing moves when the answer lands and nothing
  // reads as a fact about the wrong state. `.held` is `display: contents`, so the wrapper takes no box.
  let { held, children }: { held: boolean; children: Snippet } = $props();
</script>

<div class={['held', { 'is-held': held }]}>{@render children()}</div>
