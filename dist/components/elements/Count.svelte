<script lang="ts">
  import Metric from './Metric.svelte';

  interface Props {
    value: number;
    noun: string;
    plural?: string;
    total?: number;
    testid?: string;
    title?: string;
  }

  let { value, noun, plural, total, testid, title }: Props = $props();

  const nounText = $derived(total != null || value !== 1 ? (plural ?? `${noun}s`) : noun);
</script>

<span class="md-count" data-testid={testid} {title}>
  <Metric {value} />{#if total != null} of {total}{/if} <span class="md-count__noun">{nounText}</span>
</span>
