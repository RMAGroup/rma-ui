<script lang="ts">
  import type { Snippet } from 'svelte';
  import { persistToStorage } from '../../util/persistToStorage';

  interface Props {
    value: string;
    id?: string;
    /** WHY: named so the browser reports no unnamed field. */
    name?: string;
    disabled?: boolean;
    title?: string;
    storageKey?: string;
    testid?: string;
    onchange?: (value: string) => void;
    children: Snippet;
  }

  let {
    value = $bindable(),
    id,
    name,
    disabled = false,
    title,
    storageKey,
    testid,
    onchange,
    children,
  }: Props = $props();
</script>

<div class="select-wrapper">
  <select
    {id}
    {name}
    {title}
    bind:value
    {disabled}
    data-testid={testid}
    class="select-field"
    onchange={(e) => onchange?.(e.currentTarget.value)}
    use:persistToStorage={{
      key: storageKey,
      getValue: () => value,
      setValue: (v) => (value = v),
    }}
  >
    {@render children()}
  </select>
</div>
