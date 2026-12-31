<script lang="ts">
  import Link from '$lib/components/elements/Link.svelte';
  import SectionMarks from '$lib/components/layout/SectionMarks.svelte';
  import { keepSelectedInView } from '$lib/views/keepSelectedInView';
  import type { SectionLinkView } from '$lib/views/sectionLinkView';

  // WHY: the record page's map, fixed under its header: each section with its count and a mark
  // where something is still missing. A link, so it can be opened elsewhere and its address shared.

  interface Props {
    links: SectionLinkView[];
    activeId: string;
    onselect: (id: string) => void;
  }

  let { links, activeId, onselect }: Props = $props();
</script>

<nav class="section-links" aria-label="Sections" use:keepSelectedInView={{ activeId, links }}>
  {#each links as link (link.id)}
    <Link
      href={link.href}
      keepScroll
      class={['section-links__item', { 'section-links__item--active': activeId === link.id, 'section-links__item--empty': link.empty }]}
      title={link.missing ?? undefined}
      onclick={() => onselect(link.id)}
    >
      <span>{link.label}</span>
      <SectionMarks {link} />
    </Link>
  {/each}
</nav>
