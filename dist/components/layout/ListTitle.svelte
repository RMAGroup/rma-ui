<script lang="ts">
  import { rmaUi } from '../../rmaUi';
  import { documentTitle, listTabTitle } from '../../util/documentTitle';

  interface Props {
    title: string;
    /** WHY: a side panel sits over a page that already has its h1 and its tab title. */
    inPanel?: boolean;
  }

  let { title, inPanel = false }: Props = $props();
</script>

{#if inPanel}
  <h2 class="filter-bar__title">{title}</h2>
{:else}
  <h1 class="filter-bar__title" use:documentTitle={{ title: listTabTitle(title, rmaUi().app.title()), fallback: rmaUi().app.title() }}>{title}</h1>
{/if}
