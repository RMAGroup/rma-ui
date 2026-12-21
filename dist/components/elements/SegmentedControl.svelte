<script lang="ts" generics="V extends string | number">
  import type { MarkKind } from '../../util/statusMarks';
  import { formatNumber } from '../../util/formatNumber';
  import StatusMark from './StatusMark.svelte';

  // WHY: generic over V so numeric option ids need no string round-trip: the value comes from a
  // click callback, not a DOM attribute.

  interface Option<V> {
    value: V;
    label: string;
    count?: number;
    mark?: MarkKind | null;
    attention?: boolean;
  }

  interface Props<V> {
    options: Option<V>[];
    value: V | null;
    onchange: (value: V) => void;
    disabled?: boolean;
    look?: 'pill' | 'stages';
    testid?: string;
  }

  let {
    options,
    value,
    onchange,
    disabled = false,
    look = 'pill',
    testid,
  }: Props<V> = $props();

  function handleKeydown(event: KeyboardEvent, index: number) {
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % options.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + options.length) % options.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = options.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      onchange(options[nextIndex].value);
      // WHY: requestAnimationFrame waits for the re-render before focus moves to the pressed button.
      requestAnimationFrame(() => {
        const group = (event.currentTarget as HTMLElement).closest('.segmented-control');
        const buttons = group?.querySelectorAll<HTMLButtonElement>('.segmented-control__option');
        buttons?.[nextIndex!]?.focus();
      });
    }
  }
</script>

<div class={['segmented-control', look === 'stages' && 'segmented-control--stages']}>
  {#each options as option, i}
    {@const pressed = value === option.value}
    <button
      type="button"
      tabindex={pressed ? 0 : -1}
      class={[
        'segmented-control__option',
        pressed && 'segmented-control__option--pressed',
        option.count === 0 && 'segmented-control__option--resting',
        option.attention && 'segmented-control__option--attention',
      ]}
      data-testid={testid ? `${testid}-${option.value}` : undefined}
      {disabled}
      onclick={() => onchange(option.value)}
      onkeydown={(e) => handleKeydown(e, i)}
    >
      {#if option.mark !== undefined}
        <StatusMark mark={option.mark} label={option.label} />
      {:else}
        {option.label}
      {/if}
      {#if option.count !== undefined}
        <span class="segmented-control__count">{formatNumber(option.count)}</span>
      {/if}
    </button>
  {/each}
</div>
