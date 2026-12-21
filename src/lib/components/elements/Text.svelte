<script lang="ts">
  import type { Snippet } from 'svelte';
  import Copyable from './Copyable.svelte';
  import CopyValue from './CopyValue.svelte';
  import { copyOnClick } from './copyOnClick';

  // WHY: not a link and not a button, so the run stays selectable.

  interface Props {
    text?: string;
    children?: Snippet;
    copyable?: boolean;
    class?: string;
    title?: string;
  }
  let { text, children, copyable = false, class: className, title }: Props = $props();
</script>

{#snippet value()}
  {#if children}{@render children()}{:else}{text ?? ''}{/if}
{/snippet}

{#if copyable && (text ?? '') !== '' && copyOnClick()}
  <CopyValue text={text ?? ''} class={className}>{@render value()}</CopyValue>
{:else if copyable && (text ?? '') !== ''}
  <Copyable text={text ?? ''} class={className}>{@render value()}</Copyable>
{:else}
  <span class={className} {title}>{@render value()}</span>
{/if}
