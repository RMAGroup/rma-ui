<script lang="ts">
  import type { SectionLinkView } from '../../views/sectionLinkView';

  // WHY: a section's count and its amber ! where something is missing read the same beside its tab and beside
  // its name on a one-page record.

  interface Props {
    link: Pick<SectionLinkView, 'count' | 'missing'>;
  }

  let { link }: Props = $props();
</script>

{#if link.count !== null}<span class="md-count">{link.count}</span>{/if}
{#if link.missing}<span class="section-links__missing">!</span>{/if}
