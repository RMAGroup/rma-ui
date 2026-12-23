<script lang="ts">
  import type { Snippet } from 'svelte';
  import { registerFormSection } from '../../util/registerFormSection';

  // WHY: one section of a record page, holding its Panels: its id is the anchor a link lands on
  // (`#cargo`) and the section links follow it as the page scrolls. The Panels carry the titles.

  interface Props {
    id: string;
    register?: (anchorId: string, el: Element | null, previous?: Element) => void;
    children: Snippet;
  }

  let { id, register, children }: Props = $props();
</script>

<section {id} class="record-section" use:registerFormSection={register}>
  {@render children()}
</section>
