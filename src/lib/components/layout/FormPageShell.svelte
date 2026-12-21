<script lang="ts">
  import type { Snippet } from 'svelte';
  import ViewToolbar from '$lib/components/layout/ViewToolbar.svelte';
  import PageScroll from '$lib/components/layout/PageScroll.svelte';

  // WHY: one component for every request-form page, so they cannot drift.

  interface Props {
    title: string;
    subtitle?: string;
    testid: string;
    back: Snippet;
    controls?: Snippet;
    children: Snippet;
  }

  let { title, subtitle = '', testid, back, controls, children }: Props = $props();
</script>

<ViewToolbar testid={`${testid}-toolbar`} {lead} {controls} trailing={back} />
<PageScroll>
  {@render children()}
</PageScroll>

{#snippet lead()}
  <h1 data-testid={`${testid}-heading`}>{title}</h1>
  {#if subtitle}
    <span class="form-page-subtitle">{subtitle}</span>
  {/if}
{/snippet}
