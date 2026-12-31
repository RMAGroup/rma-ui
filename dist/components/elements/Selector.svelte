<script lang="ts" generics="V extends string | number">
  // WHY: the one dropdown: a Combobox with one entry always chosen, so any list of choices is narrowed
  // by typing. Its width comes from a hidden `.selector-sizer` that stacks every label, so the box fits
  // its widest choice with no JS measurement; `fill` takes the field's width instead.

  import { persistToStorage } from '../../util/persistToStorage';
  import type { MarkKind } from '../../util/statusMarks';
  import StatusMark from './StatusMark.svelte';
  import Combobox from './Combobox.svelte';
  import type { ComboboxItem } from './comboboxHandler.svelte';

  interface Props {
    items: { value: V; label: string; sublabel?: string; mark?: MarkKind; resting?: boolean }[];
    value: V | null;
    onchange?: (value: V | null) => void;
    /** WHY: for a value the page filled in: picking the entry already shown says it is the person's own choice. */
    onrepick?: (value: V | null) => void;
    disabled?: boolean;
    loading?: boolean;
    /** WHY: also the first row, which stands for no choice ("All customers"). */
    placeholder?: string;
    id?: string;
    name?: string;
    title?: string;
    storageKey?: string;
    testid?: string;
    class?: string;
    size?: 'xtra-small' | 'small' | 'medium' | 'large';
    labelTitle?: boolean;
    fill?: boolean;
  }

  let {
    items,
    value,
    onchange,
    onrepick,
    disabled = false,
    loading = false,
    placeholder,
    id,
    name,
    title,
    storageKey,
    testid,
    class: extraClass,
    size,
    labelTitle = false,
    fill = false,
  }: Props = $props();

  let wrapper: HTMLDivElement | undefined;

  const rows = $derived<ComboboxItem<V | null>[]>([
    ...(placeholder === undefined ? [] : [{ value: null, code: '', label: placeholder }]),
    ...items.map((item) => ({ ...item, code: '' })),
  ]);
  const chosenLabel = $derived(rows.find((row) => row.value === value)?.label);

  // CONTRACT(Browser): setting an input's value fires no change event, and persistToStorage saves on one.
  function choose(chosen: V | null) {
    if (chosen === value) {
      onrepick?.(chosen);
      return;
    }
    onchange?.(chosen);
    wrapper?.dispatchEvent(new Event('change'));
  }
</script>

<div
  bind:this={wrapper}
  class={['select-wrapper', !fill && 'selector-auto-width', extraClass]}
  use:persistToStorage={{
    key: storageKey,
    getValue: () => (value == null ? '' : String(value)),
    setValue: (stored) => onchange?.(items.find((item) => String(item.value) === stored)?.value ?? null),
  }}
>
  {#if !fill}
    <div class={['selector-sizer', size]}>
      {#each rows as row (row.value)}<span>{#if row.mark}<StatusMark mark={row.mark} />{' '}{/if}{row.label}</span>{/each}
    </div>
  {/if}
  <Combobox
    {id}
    name={name ?? testid}
    {size}
    {testid}
    items={rows}
    {value}
    disabled={disabled || loading}
    {loading}
    placeholder={placeholder ?? ''}
    label={title ?? (labelTitle ? chosenLabel : undefined)}
    showCode={false}
    choice
    onchange={choose}
  />
</div>
