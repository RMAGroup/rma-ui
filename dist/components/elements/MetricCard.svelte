<script lang="ts">
  import Metric from './Metric.svelte';

  // WHY: 'hero' is unused but kept as a tested variant for a card that wants the vertical shape.

  export type MetricVariant = 'hero' | 'inline';

  interface Props {
    variant?: MetricVariant;
    label: string;
    value: string | number;
  }

  let { variant = 'inline', label, value }: Props = $props();
</script>

{#if variant === 'hero'}
  <div class="metric-card metric-card--hero">
    <span class="metric-card__label">{label}</span>
    <Metric {value} size="lg" tone="attention" />
  </div>
{:else}
  <div class="metric-card metric-card--inline">
    <Metric {label} {value} />
  </div>
{/if}
