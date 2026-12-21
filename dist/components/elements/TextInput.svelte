<script lang="ts">
  import { persistToStorage } from '../../util/persistToStorage';
  import { registerPageFilterInput } from '../../util/pageFilterFocus';

  type InputType = 'text' | 'tel' | 'email' | 'url' | 'search';

  interface Props {
    value: string;
    type?: InputType;
    id?: string;
    name?: string;
    class?: string;
    placeholder?: string;
    title?: string;
    disabled?: boolean;
    required?: boolean;
    maxlength?: number;
    storageKey?: string;
    filterFocusTarget?: boolean;
    /** WHY: clearing calls only `oninput('')`; `onchange` and `oninputraw` are not called. */
    clearable?: boolean;
    testid?: string;
    sanitize?: (raw: string) => string;
    oninput?: (value: string) => void;
    oninputraw?: (e: InputEvent) => void;
    onchange?: (value: string) => void;
    onkeydown?: (e: KeyboardEvent) => void;
  }

  let {
    value = $bindable(),
    type = 'text',
    id,
    name,
    class: className,
    placeholder,
    title,
    disabled = false,
    required = false,
    maxlength,
    storageKey,
    filterFocusTarget = false,
    clearable = false,
    testid,
    sanitize,
    oninput,
    oninputraw,
    onchange,
    onkeydown,
  }: Props = $props();
</script>

{#if clearable}
  <span class="text-input-clearable">
    {@render field()}
    {#if value && !disabled}
      <button
        type="button"
        class="text-input-clear"
        tabindex="-1"
        data-testid={testid ? `${testid}-clear` : undefined}
        onmousedown={(e) => {
          // WHY: keeps focus and caret in the field, as Combobox's clear does.
          e.preventDefault();
          value = '';
          oninput?.('');
        }}
      >×</button>
    {/if}
  </span>
{:else}
  {@render field()}
{/if}

{#snippet field()}
  <input
    {type}
    {id}
    {name}
    {placeholder}
    {title}
    {disabled}
    {required}
    maxlength={maxlength}
    data-testid={testid}
    bind:value
    class={['text-input-field', className].filter(Boolean).join(' ')}
    oninput={(e: InputEvent & { currentTarget: EventTarget & HTMLInputElement }) => {
      oninputraw?.(e);
      const raw = e.currentTarget.value;
      const clean = sanitize ? sanitize(raw) : raw;
      if (clean !== raw) {
        // WHY: the DOM value is patched so the bound value matches after sanitizing; the caret goes
        // to the end.
        e.currentTarget.value = clean;
        value = clean;
      }
      oninput?.(clean);
    }}
    onchange={(e) => onchange?.(e.currentTarget.value)}
    {onkeydown}
    use:persistToStorage={{
      key: storageKey,
      getValue: () => value,
      setValue: (v) => (value = v),
    }}
    use:registerPageFilterInput={filterFocusTarget}
  />
{/snippet}
