<script lang="ts">
  import type { Snippet } from 'svelte';
  import { wideFormFrame } from './wideFormFrame.svelte';
  import { registerFormSection } from '../../util/registerFormSection';
  import { SUBMIT_PANEL_ANCHOR, type SectionNavigation } from '../../util/sectionNavigation.svelte';

  // WHY: the status panel is rendered in one place only: a sticky right column when wide
  // (wideFormFrame), the end of the form above the footer when narrow. Render a slideout the form
  // opens OUTSIDE this frame: the sticky status column is a stacking context that would put the
  // footer over the slideout's backdrop.

  interface Props {
    children: Snippet;
    rail?: Snippet;
    status?: Snippet;
    footer?: Snippet;
    nav?: SectionNavigation;
  }

  let { children, rail, status, footer, nav }: Props = $props();
</script>

<div class={['vr-layout', !rail && 'vr-layout--single', status && wideFormFrame?.current && 'vr-layout--status']}>
  {#if rail}
    <div class="vr-layout__rail">
      {@render rail()}
    </div>
  {/if}
  <div class="vr-layout__scroll">
    {@render children()}
    {#if status && !wideFormFrame?.current}
      <div class="vr-layout__end" id={SUBMIT_PANEL_ANCHOR} use:registerFormSection={nav?.registerPanel}>
        {@render status()}
      </div>
    {/if}
    {@render footer?.()}
  </div>
  {#if status && wideFormFrame?.current}
    <div class="vr-layout__status" id={SUBMIT_PANEL_ANCHOR} use:registerFormSection={nav?.registerPanelTarget}>
      {@render status()}
    </div>
  {/if}
</div>
