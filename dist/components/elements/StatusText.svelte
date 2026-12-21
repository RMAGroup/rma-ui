<script lang="ts">
  import type { Snippet } from 'svelte';
  import StatusMark from './StatusMark.svelte';
  import type { ToneVariant } from '../../util/tone';

  // WHY: a status is never a coloured word: it is a StatusMark. A warning is the honey diamond beside
  // a dark word, not amber text, so it keeps its meaning.

  interface Props {
    message?: string;
    /** WHY: a sentence that holds a link needs markup in the same span; a warning still takes `message`. */
    children?: Snippet;
    variant?: ToneVariant;
    title?: string;
  }

  let { message = '', children, variant = 'default', title }: Props = $props();
</script>

{#if variant === 'warning'}
  <StatusMark mark="flag" label={message} />
{:else}
  <span class="status-text tone-{variant}" {title}>{#if children}{@render children()}{:else}{message}{/if}</span>
{/if}
