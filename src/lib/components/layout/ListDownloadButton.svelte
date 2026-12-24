<script lang="ts">
  import Button from '$lib/components/elements/Button.svelte';
  import Icon from '$lib/components/icons/Icon.svelte';
  import type { TableFilterView } from '$lib/views/tableFilterView';

  interface Props {
    filter: TableFilterView;
    testid: string;
    ondownload: () => void;
  }

  let { filter, testid, ondownload }: Props = $props();
</script>

{#if filter.offersDownload !== false}
  <Button ungated size="small" iconOnly {testid} disabled={!filter.canDownload} title={filter.downloadTitle} onclick={ondownload}>
    {#snippet icon()}<Icon name="download" size={14} />{/snippet}
  </Button>
{/if}
