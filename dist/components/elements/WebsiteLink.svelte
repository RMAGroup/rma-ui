<script lang="ts">
  import { websiteLinkHref } from '../../util/webSiteUrl';

  interface Props {
    url: string | null | undefined;
    label?: string;
    class?: string;
    title?: string;
  }

  let { url, label, class: className, title }: Props = $props();
</script>

{#if url}
  {@const href = websiteLinkHref(url)}
  {#if href}
    <a
      {href}
      target="_blank"
      rel="noopener noreferrer"
      class={className}
      {title}>{label ?? url}</a
    >
  {:else}
    {label ?? url}
  {/if}
{/if}
