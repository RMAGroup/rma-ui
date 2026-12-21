<script lang="ts">
  // WHY: a real <input type="file"> stays for the OS dialog, focus and the form contract; the chrome
  // around it is app-styled. Clearing resets el.value so the same file can be picked again and still
  // fire onchange. `clearAfterPick` empties the input after onchange read it, for a picker that only
  // adds to a list the caller owns.

  import { formatFileSize } from '../../util/formatFileSize';

  interface Props {
    el?: HTMLInputElement | null;
    id?: string;
    name?: string;
    accept?: string;
    multiple?: boolean;
    disabled?: boolean;
    class?: string;
    testid?: string;
    onchange?: (files: FileList | null) => void;
    value?: File | null;
    hint?: string;
    chrome?: boolean;
    clearAfterPick?: boolean;
  }

  let {
    el = $bindable(null),
    id,
    name,
    accept,
    multiple = false,
    disabled = false,
    class: className,
    testid,
    onchange,
    value = null,
    hint,
    chrome = true,
    clearAfterPick = false,
  }: Props = $props();

  function triggerPicker() {
    if (!disabled) el?.click();
  }

  function picked(e: Event & { currentTarget: HTMLInputElement }) {
    onchange?.(e.currentTarget.files);
    if (clearAfterPick) e.currentTarget.value = '';
  }

  function clearSelection(e: MouseEvent) {
    e.stopPropagation();
    if (el) el.value = '';
    onchange?.(null);
  }
</script>

{#if chrome}
  <div
    class={['file-picker', disabled ? 'file-picker--disabled' : '', className]
      .filter(Boolean)
      .join(' ')}
  >
    <input
      bind:this={el}
      type="file"
      {id}
      {name}
      {accept}
      {multiple}
      {disabled}
      data-testid={testid}
      class="file-picker__native"
      onchange={picked}
    />
    {#if value}
      <div class="file-picker__selected">
        <span class="file-picker__filename" title={value.name}>{value.name}</span>
        <span class="file-picker__filesize">{formatFileSize(value.size)}</span>
        <button
          type="button"
          class="file-picker__clear"
          disabled={disabled}
          title="Clear selection"
          onclick={clearSelection}
        >×</button>
      </div>
    {:else}
      <div class="file-picker__empty">
        <button type="button" class="small" disabled={disabled} onclick={triggerPicker}>
          Choose file…
        </button>
        {#if hint}<span class="file-picker__hint muted">{hint}</span>{/if}
      </div>
    {/if}
  </div>
{:else}
  <input
    bind:this={el}
    type="file"
    {id}
    {name}
    {accept}
    {multiple}
    {disabled}
    data-testid={testid}
    class={['file-input-field', className].filter(Boolean).join(' ')}
    onchange={picked}
  />
{/if}
