<script lang="ts">
  import type { Snippet } from 'svelte';
  import { copyToClipboard } from '../../util/clipboard';
  import { COPIED_FLASH_MS, shouldCopyOnClick } from './copyValue';

  // WHY: a whole value copies on click, as skd-client's fields do, so no icon sits beside each value.
  // `text` is what lands on the clipboard and may differ from what shows.

  interface Props {
    text: string;
    class?: string;
    children: Snippet;
  }

  let { text, class: className, children }: Props = $props();

  let copied = $state(false);
  async function copy(e: Event) {
    if (!shouldCopyOnClick(e.target, window.getSelection()?.toString() ?? '')) return;
    e.stopPropagation();
    if (await copyToClipboard(text)) {
      copied = true;
      setTimeout(() => (copied = false), COPIED_FLASH_MS);
    }
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      void copy(e);
    }
  }
</script>

<span
  class={['copy-value', { 'copy-value--copied': copied }, className]}
  role="button"
  tabindex="0"
  title={copied ? 'Copied' : 'Copy'}
  data-testid="copy-value"
  onclick={copy}
  onkeydown={key}
>{@render children()}{#if copied}<span class="copy-value__done" aria-live="polite">✓ Copied</span>{/if}</span>
