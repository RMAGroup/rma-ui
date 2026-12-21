<script lang="ts">
  // WHY: page-chrome help (size small) is deliberately rare; most pages need only a one-line
  // DataTable `caption`.
  import type { Snippet } from 'svelte';
  import Button from './Button.svelte';
  import Icon from '../icons/Icon.svelte';
  import SlideoutPanel from '../layout/SlideoutPanel.svelte';
  import CommandPanel from '../layout/CommandPanel.svelte';

  interface Props {
    title: string;
    /** WHY: `content`, not `children`, so it does not collide with the children snippet the panels use. */
    content: Snippet;
    size?: 'small' | 'xtra-small';
    width?: string;
  }

  let { title, content, size = 'small', width = 'var(--slideout-md)' }: Props = $props();

  let show = $state(false);

  function open() {
    show = true;
  }

  function close() {
    show = false;
  }
</script>

<Button ungated class="help-button" {size} title="Help" onclick={open}>
  <Icon name="help-circle" size={size === 'xtra-small' ? 16 : 18} />
</Button>

<SlideoutPanel {width} right={true} bind:show onclose={close}>
  <CommandPanel {title} cancelLabel="Close" onclose={close}>
    {#snippet children()}
      <div class="help-content">
        {@render content()}
      </div>
    {/snippet}
  </CommandPanel>
</SlideoutPanel>
