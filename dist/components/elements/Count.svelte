<script lang="ts">
  import Metric from './Metric.svelte';

  // WHY: the one way a list says how many rows it has: "1,000 of 55,484 shipments", or "268 customers" when
  // it shows them all. The numbers stand out; the words stay quiet.

  interface Props {
    value: number;
    total?: number;
    noun?: string;
    plural?: string;
    testid?: string;
    title?: string;
  }

  let { value, total = value, noun, plural, testid, title }: Props = $props();

  const nounText = $derived(total === 1 ? noun : (plural ?? `${noun}s`));
</script>

<span class="list-count" data-testid={testid} {title}>
  {#if value < total}<Metric {value} />{' of '}{/if}<Metric value={total} />{#if noun}{` ${nounText}`}{/if}
</span>
