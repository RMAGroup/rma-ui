<script lang="ts">
  import StatusText from '$lib/components/elements/StatusText.svelte';

  // WHY: why a button is off is page text under the row of buttons, one line per distinct reason, never a
  // hover title, so a narrow screen shows the whole sentence.

  interface Props {
    reasons: readonly string[];
    testid?: string;
  }

  let { reasons, testid = 'action-reasons' }: Props = $props();
  const distinct = $derived([...new Set(reasons)]);
</script>

{#if distinct.length > 0}
  <div class="action-reasons" data-testid={testid}>
    {#each distinct as reason (reason)}
      <p class="action-reasons__line"><StatusText message={reason} variant="muted" /></p>
    {/each}
  </div>
{/if}
