<script lang="ts">
  import type { Snippet } from 'svelte';

  // WHY: below 1100px the evidence column stacks under the main column, so nothing is clipped down
  // to 640px. A page with no evidence passes none, so its islands take the whole width. `paired`
  // sets the short Panels of one RecordSection two to a row, so a two-row table does not fill a line.

  interface Props {
    main: Snippet;
    evidence?: Snippet;
    wideEvidence?: boolean;
    calm?: boolean;
    evidenceFirst?: boolean;
    paired?: boolean;
  }

  let { main, evidence, wideEvidence = false, calm = false, evidenceFirst = false, paired = false }: Props = $props();
</script>

<div
  class={[
    'detail-layout',
    !evidence && 'detail-layout--solo',
    evidence && wideEvidence && 'detail-layout--evidence-wide',
    calm && 'detail-layout--calm',
    evidence && evidenceFirst && 'detail-layout--evidence-first',
    paired && 'detail-layout--paired',
  ]}
>
  <div class="detail-layout__main">{@render main()}</div>
  {#if evidence}
    <div class="detail-layout__evidence">{@render evidence()}</div>
  {/if}
</div>
