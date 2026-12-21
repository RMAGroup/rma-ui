<script lang="ts">
  import type { Snippet } from 'svelte';
  import { fade } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { overlayRegistry } from '../../util/overlayRegistry';
  import { handleSlideoutEscape } from '../../util/slideoutEscape';
  import { slideDuration } from '../../util/motion';

  // WHY: mounted only while open, so a closed panel leaves the DOM: nothing parked off-screen
  // catches clicks over the page or sits in the tab order.

  interface Props {
    show?: boolean;
    width?: string;
    right?: boolean;
    style?: string;
    onclose?: () => void;
    shouldCloseOnEscape?: () => boolean;
    header?: Snippet;
    children?: Snippet;
    footer?: Snippet;
  }

  let {
    show = $bindable(false),
    width = '100px',
    right = false,
    style = '',
    onclose,
    shouldCloseOnEscape,
    header,
    children,
    footer
  }: Props = $props();

  let dialog_style = $derived(`--slideout-width: ${width};${style}`);
  let isStructured = $derived(!!header || !!footer);

  // WHY: 100% of the panel's own width works for any width and either dock side. The duration is
  // --duration-slide (0 under reduced motion), shared with the backdrop fade so both finish together.
  function slideX(_node: HTMLElement, { fromRight }: { fromRight: boolean }) {
    return {
      duration: slideDuration(),
      easing: cubicOut,
      css: (t: number) => `transform: translateX(${(1 - t) * 100 * (fromRight ? 1 : -1)}%)`
    };
  }

  // WHY: Escape closes only the topmost open panel, so a slideout opened over another leaves the
  // one underneath open.
  const panelToken = Symbol('slideout');

  function handleKeyup(e: KeyboardEvent) {
    handleSlideoutEscape(e, {
      show,
      token: panelToken,
      shouldClose: shouldCloseOnEscape,
      close: () => {
        show = false;
        handleClose();
      },
    });
  }

  // WHY: one increment paired with exactly one decrement through the effect's own cleanup, which runs
  // both when `show` turns false and when the panel is destroyed while open (navigating away).
  // effect: reviewed - reads only `show`; overlayRegistry is a plain non-reactive counter, so its writes cannot re-trigger this effect, and the cleanup is what settles close, unmount-while-open and repeat opens
  $effect(() => {
    if (!show) return;
    return overlayRegistry.openPanel(panelToken);
  });

  // WHY: the decrement runs before the ~300ms outro ends, so for that window overlayRegistry reports
  // no overlay. Accepted: the panel is dismissed, and deferring to outroend is not worth its
  // complexity in a generic primitive.

  function handleClose() {
    onclose?.();
  }
</script>

<!-- WHY: listens for the component's lifetime in the capture phase, so navHandler's document capture
     interceptor fires first and can swallow an Escape that only cleared the nav filter. -->
<svelte:body onkeyupcapture={handleKeyup} />

{#if show}
  <div
    class="slide-out-panel"
    class:right
    style={dialog_style}
    transition:slideX={{ fromRight: right }}
  >
    {#if isStructured}
      <div class="panel-structured">
        {#if header}
          <div class="panel-header">{@render header()}</div>
        {/if}
        {#if children}
          <div class="panel-body">{@render children()}</div>
        {/if}
        {#if footer}
          <div class="panel-footer">{@render footer()}</div>
        {/if}
      </div>
    {:else if children}
      {@render children()}
    {/if}
  </div>

  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="background" onclick={handleClose} transition:fade={{ duration: slideDuration() }}></div>
{/if}
