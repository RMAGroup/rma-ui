<script lang="ts">
  import type { Snippet } from 'svelte';

  // WHY: the one component that emits `.inline-confirm*`, so a restyle is a change here and in elements.css.

  interface Props {
    prompt: string;
    detail?: Snippet;
    stacked?: boolean;
    children: Snippet;
  }

  let { prompt, detail, stacked = false, children }: Props = $props();
</script>

<!-- INVARIANT(validate-component-classes.ts): each class is a literal, so the validator sees every one the component emits. -->
<div class={['inline-confirm', stacked && 'inline-confirm--stacked']}>
  <span class="inline-confirm__prompt">{prompt}</span>
  {#if detail}
    <span class="inline-confirm__detail">{@render detail()}</span>
  {/if}
  {#if stacked}
    <span class="inline-confirm__buttons">{@render children()}</span>
  {:else}
    {@render children()}
  {/if}
</div>
