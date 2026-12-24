<script module lang="ts">
  /** WHY: named for what the person holds, never for a role: which person it stands for is the app's. */
  export type StepMapDrawingName = 'document' | 'tick' | 'building';
</script>

<script lang="ts">
  // WHY: not in Icon.svelte, whose icons are 24×24 strokes: these are filled 48×48 figures, and what the
  // person holds covers the shoulder with the card's own ground.
  let { name }: { name: StepMapDrawingName } = $props();
</script>

<svg class="step-map__drawing" viewBox="0 0 48 48">
  <circle cx="19" cy="13" r="8" fill="currentColor" />
  <path d="M4 44c0-12 6-19 15-19s15 7 15 19z" fill="currentColor" />
  {#if name === 'document'}
    <path class="step-map__drawing-ground" d="M27 22h12l5 5v17H27z" stroke="currentColor" stroke-width="2" />
    <path d="M31 30h8M31 35h9M31 40h6" stroke="currentColor" stroke-width="2" />
  {:else if name === 'tick'}
    <circle class="step-map__drawing-ground" cx="35" cy="33" r="10.5" stroke="currentColor" stroke-width="2" />
    <path d="M30 33l4 4 7-8" fill="none" stroke="currentColor" stroke-width="2.6" />
  {:else if name === 'building'}
    <path class="step-map__drawing-ground" d="M26 20h18v24H26z" stroke="currentColor" stroke-width="2" />
    <path d="M30 26h3M37 26h3M30 32h3M37 32h3M33 44v-6h4v6" fill="none" stroke="currentColor" stroke-width="2.2" />
  {/if}
</svg>
