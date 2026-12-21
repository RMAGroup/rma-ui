<script lang="ts">
  import { MARKS, type MarkKind } from '../../util/statusMarks';

  // WHY: the vocabulary that owns a value decides its mark (statusMarks.ts); this only draws. The
  // mark is decorative beside the word, so it carries no ARIA.

  interface Props {
    mark: MarkKind | null;
    label?: string;
  }

  let { mark, label }: Props = $props();
</script>

{#if mark}
  {@const spec = MARKS[mark]}
  <span class={['status-mark', `status-mark--${mark}`, spec.word === 'soft' && 'status-mark--settled']}>
    <svg class="status-mark__shape" viewBox="0 0 12 12">
      {#if spec.shape === 'ring'}
        <circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" stroke-width="1.5" />
      {:else if spec.shape === 'half'}
        <circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" stroke-width="1.5" />
        <path d="M6 1.75a4.25 4.25 0 0 0 0 8.5z" fill="currentColor" />
      {:else if spec.shape === 'dot'}
        <circle cx="6" cy="6" r="5" fill="currentColor" />
      {:else if spec.shape === 'tick'}
        <path d="M2 6.6 4.7 9.3 10 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
      {:else if spec.shape === 'dash'}
        <path d="M2.5 6h7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
      {:else}
        <path d="M6 .8 11.2 6 6 11.2.8 6z" fill="currentColor" />
      {/if}
    </svg>
    {#if label !== undefined}<span class="status-mark__word">{label}</span>{/if}
  </span>
{:else if label !== undefined}
  <span class="status-mark">{label}</span>
{/if}
