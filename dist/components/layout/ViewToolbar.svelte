<script lang="ts">
  import type { Snippet } from 'svelte';

  // WHY: it owns the `view-toolbar*` classes so a page composes it and never writes them.

  interface Props {
    testid?: string;
    singleRow?: boolean;
    lead: Snippet;
    controls?: Snippet;
    trailing?: Snippet;
  }

  let {
    testid,
    singleRow = false,
    lead,
    controls,
    trailing,
  }: Props = $props();
</script>

<div
  class={[
    'view-toolbar',
    {
      'view-toolbar--single-row': singleRow,
    },
  ]}
  data-testid={testid}
>
  <div class="view-toolbar__lead">
    {@render lead()}
  </div>

  <div class="view-toolbar__controls">
    {@render controls?.()}
  </div>

  {#if trailing}
    <div class="view-toolbar__trailing">
      {@render trailing()}
    </div>
  {/if}
</div>
