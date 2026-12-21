<script lang="ts">
  import Button from '$lib/components/elements/Button.svelte';
  import StatusMark from '$lib/components/elements/StatusMark.svelte';
  import { sectionMarkOf, type SectionViewModel } from '$lib/util/sectionNavigation.svelte';

  // WHY: a map and nothing else: what is still needed is the "Needed to submit" list's job.

  interface Props {
    sections: SectionViewModel[];
    activeId: string;
    onselect: (anchorId: string) => void;
    submit?: { anchorId: string; label: string; done: boolean };
  }

  let { sections, activeId, onselect, submit }: Props = $props();
</script>

<nav class="vr-rail">
  <ul class="vr-rail__list">
    {#each sections as section (section.id)}
      <li>
        <Button
          ungated
          class={['vr-rail__item', { 'vr-rail__item--active': activeId === section.anchorId }]}
          testid={`section-${section.id}`}
          onclick={() => onselect(section.anchorId)}
        >
          {#if sectionMarkOf(section.status) === 'done'}
            <StatusMark mark="done" />
          {:else if sectionMarkOf(section.status) === 'open'}
            <StatusMark mark="draft" />
          {/if}
          <span class="vr-rail__label">{section.label}</span>
        </Button>
      </li>
    {/each}
    {#if submit}
      <li class="vr-rail__divider"></li>
      <li>
        <Button
          ungated
          class={['vr-rail__item', { 'vr-rail__item--active': activeId === submit.anchorId }]}
          testid="section-submit"
          onclick={() => onselect(submit.anchorId)}
        >
          <StatusMark mark={submit.done ? 'done' : 'draft'} />
          <span class="vr-rail__label">{submit.label}</span>
        </Button>
      </li>
    {/if}
  </ul>
</nav>
