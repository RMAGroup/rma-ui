<script lang="ts">
  import type { Snippet } from 'svelte';
  import Button from '$lib/components/elements/Button.svelte';
  import { dismissOutside } from '$lib/util/dismissOutside';

  // WHY: the page declares its action Buttons once, in `actions(menu)`, and this renders the snippet
  // twice: inline (`menu` false) and in a "More" menu (`menu` true); elements.css shows one or the
  // other at the 720px breakpoint. Page contract: a primary action renders only when `!menu`, a
  // secondary renders in both, and an inline primary-styled secondary passes `class={secondaryClass}`.

  export interface ToolbarActionsArg {
    menu: boolean;
    secondaryClass?: string;
  }

  interface Props {
    actions: Snippet<[ToolbarActionsArg]>;
    hint?: string | null;
    related?: Snippet;
    back?: Snippet;
  }

  let { actions, hint, related, back }: Props = $props();

  let open = $state(false);
  const close = () => (open = false);
</script>

<div class="toolbar-actions" data-testid="toolbar-actions">
  <div class="toolbar-actions__buttons">
    {@render actions({ menu: false, secondaryClass: 'toolbar-actions__secondary-btn' })}
    {#if hint}<span class="toolbar-actions__hint">{hint}</span>{/if}
    <div class="toolbar-actions__more" use:dismissOutside={close}>
      <Button ungated size="small" testid="toolbar-more" onclick={() => (open = !open)}>More</Button>
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class={['toolbar-actions__menu', { 'is-open': open }]} onclick={close}>
        {@render actions({ menu: true })}
      </div>
    </div>
  </div>
  {#if related}
    <div class="toolbar-actions__related">{@render related()}</div>
  {/if}
  {#if back}
    <div class="toolbar-actions__back">{@render back()}</div>
  {/if}
</div>
