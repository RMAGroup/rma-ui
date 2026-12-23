<script lang="ts" generics="Id extends string">
  import type { Snippet } from 'svelte';
  import type { RecordMeasurement } from '$lib/util/recordLayoutFit';
  import SectionMarks from '$lib/components/layout/SectionMarks.svelte';
  import type { SectionLinkView } from '$lib/views/sectionLinkView';
  import { measureRecordSections } from '$lib/util/measureRecordSections';
  import { registerFormSection } from '$lib/util/registerFormSection';

  // WHY: a record page whose sections fit above the fold shows them on one page, each under its name,
  // instead of as tabs. The wrapper sits directly in the page scroller, so its height is what the sections
  // need; a section with nothing in it is one line with its add action, so an empty record fits; the action reports it for the key the layout orchestrator is waiting on.

  type SectionName = Pick<SectionLinkView, 'label' | 'count' | 'missing' | 'empty'> & { id: Id };

  interface Props {
    sections: SectionName[];
    measureKey: string | null;
    dataVersion: string;
    settledKey: string | null;
    onmeasure: (key: string, measurement: RecordMeasurement) => void;
    section: Snippet<[Id]>;
    emptyActions?: Snippet<[Id]>;
    register?: (anchorId: string, el: Element | null, previous?: Element) => void;
    /** WHY: false where each section's Panel is already titled, so a name is never written twice. */
    headings?: boolean;
  }

  let { sections, measureKey, dataVersion, settledKey, onmeasure, section, emptyActions, register, headings = true }: Props = $props();
</script>

<div class="record-sections" use:measureRecordSections={{ key: measureKey, version: dataVersion, settledKey, onmeasure }}>
  {#each sections as named (named.id)}
    {#if named.empty}
      {@render emptyLine(named)}
    {:else}
      {@render fullSection(named)}
    {/if}
  {/each}
</div>

{#snippet fullSection(named: SectionName)}
  <div class="record-sections__group" data-record-section={named.id}>
    {#if headings}<h2 class="record-sections__name">{named.label} <SectionMarks link={named} /></h2>{/if}
    {@render section(named.id)}
  </div>
{/snippet}

{#snippet emptyLine(named: SectionName)}
  <div class="record-sections__line" id={named.id} data-record-section={named.id} use:registerFormSection={register}>
    <h2 class="record-sections__name">{named.label} <SectionMarks link={named} /></h2>
    <span class="record-sections__none">none yet</span>
    {#if emptyActions}{@render emptyActions(named.id)}{/if}
  </div>
{/snippet}
