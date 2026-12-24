<script lang="ts">
  import Button from '../elements/Button.svelte';
  import Icon from '../icons/Icon.svelte';
  import type { TableFilterView } from '../../views/tableFilterView';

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
