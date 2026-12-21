<script lang="ts">
  import Button from '$lib/components/elements/Button.svelte';
  import Icon from '$lib/components/icons/Icon.svelte';
  import { copyToClipboard } from '$lib/util/clipboard';

  // WHY: the only thing that draws the copy icon or writes to the clipboard, so "copy this" has one
  // component and one look. An inline button hides at rest and shows on hover or focus of its
  // Copyable, so never place one outside a Copyable.

  interface Props {
    text: string;
    inline?: boolean;
  }

  let { text, inline = false }: Props = $props();

  let copied = $state(false);
  async function copy() {
    if (await copyToClipboard(text)) {
      copied = true;
      setTimeout(() => (copied = false), 1400);
    }
  }
</script>

<Button
  ungated
  size="xtra-small"
  iconOnly
  class={['copy-button', inline && 'copy-button--inline', copied && 'copy-button--copied']}
  onclick={copy}
>
  {#snippet icon()}<Icon name={copied ? 'check' : 'copy'} size={inline ? 12 : 14} />{/snippet}
</Button>
