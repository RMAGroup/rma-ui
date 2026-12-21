<script lang="ts">
  import type { MarkKind } from '../../util/statusMarks';
  import { formatNumber } from '../../util/formatNumber';
  import StatusMark from './StatusMark.svelte';

  interface Props {
    checked: boolean;
    id?: string;
    name?: string;
    disabled?: boolean;
    label?: string;
    /** WHY: names a box that has no label of its own, such as a table row's tick. */
    ariaLabel?: string;
    count?: number;
    mark?: MarkKind | null;
    testid?: string;
    onchange?: (checked: boolean) => void;
  }

  let {
    checked = $bindable(false),
    id,
    name,
    disabled = false,
    label,
    ariaLabel,
    count,
    mark,
    testid,
    onchange,
  }: Props = $props();
</script>

{#if label}
  <label class={['checkbox-wrapper', count === 0 && !checked && 'checkbox-wrapper--resting']}>
    <input
      type="checkbox"
      {id}
      {name}
      {disabled}
      data-testid={testid}
      bind:checked
      onchange={(e) => onchange?.(e.currentTarget.checked)}
    />
    {#if mark}
      <StatusMark {mark} {label} />
    {:else}
      <span>{label}</span>
    {/if}
    {#if count !== undefined}
      <span class="checkbox-wrapper__count">{formatNumber(count)}</span>
    {/if}
  </label>
{:else}
  <input
    type="checkbox"
    aria-label={ariaLabel}
    {id}
    {name}
    {disabled}
    data-testid={testid}
    bind:checked
    onchange={(e) => onchange?.(e.currentTarget.checked)}
  />
{/if}
