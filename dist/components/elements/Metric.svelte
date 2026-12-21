<script lang="ts">
  import { formatNumber } from '../../util/formatNumber';

  // WHY: a labelled value is near-black, not blue: blue is reserved for links and clickable things.

  interface Props {
    value: string | number;
    label?: string;
    onclick?: () => void;
    size?: 'sm' | 'md' | 'lg' | 'dashboard';
    tone?: 'accent' | 'attention' | 'plain' | 'neutral';
  }

  let { value, label, onclick, size = 'sm', tone = 'accent' }: Props = $props();

  const displayValue = $derived(typeof value === 'number' ? formatNumber(value) : value);

  const colorClass = $derived(
    tone === 'accent'
      ? 'metric-inline--accent'
      : tone === 'neutral'
        ? 'metric-inline--strong'
        : tone === 'attention'
          ? (typeof value === 'number' && Number.isFinite(value) && value > 0
              ? 'metric-inline--attention-on'
              : 'metric-inline--muted')
          :
            (value === 0
              ? 'metric-inline--muted'
              : 'metric-inline--strong')
  );
</script>

{#if label !== undefined}
  {#if onclick !== undefined}
    <button class="metric metric--clickable" {onclick}>
      <span class="metric__label">{label}</span>
      <span class="metric__value">{displayValue}</span>
    </button>
  {:else}
    <div class="metric">
      <span class="metric__label">{label}</span>
      <span class="metric__value">{displayValue}</span>
    </div>
  {/if}
{:else}
  <span class={['metric-inline', size !== 'sm' ? `metric-inline--${size}` : '', colorClass]}>{displayValue}</span>
{/if}
