<script lang="ts">
  // WHY: the Required tag shows only while the field is empty; a present value with an error shows
  // the error, never a green tick beside a red message.

  import type { Snippet } from 'svelte';

  interface Props {
    label?: string;
    mandatory?: boolean;
    satisfied?: boolean;
    for?: string;
    fullWidth?: boolean;
    type?: 'checkbox';
    hint?: string;
    /** WHY: it takes the hint's place in the label row, so an error appearing never changes the
     *  field's height or shifts the grid. */
    error?: string;
    /** WHY: where a prefilled value came from ("You", "Your last on Import"), so a guess is never
     *  silent; the caller clears it once the person changes the value. */
    source?: string | null;
    /** WHY: the tint alone, for fields whose source is named once beside them (a row's head), not on every field. */
    prefilled?: boolean;
    children: Snippet;
  }

  let {
    label,
    mandatory = false,
    satisfied = false,
    for: htmlFor,
    fullWidth = false,
    type,
    hint,
    error,
    source = null,
    prefilled = false,
    children,
  }: Props = $props();
</script>

<div
  class="field"
  class:field--satisfied={mandatory && satisfied && !error}
  class:field--required={mandatory && (!satisfied || !!error)}
  class:field--error={!!error}
  class:field--full={fullWidth}
  class:field--checkbox={type === 'checkbox'}
  class:field--prefilled={!!source || prefilled}
>
  {#if type === 'checkbox'}
    <div class="field-control field-control--row">
      {@render children()}
      {#if label}<label for={htmlFor}>{label}</label>{/if}
    </div>
  {:else}
    <div class="field-labelrow" class:field-labelrow--bare={!label}>
      {#if label}
        {#if htmlFor}
          <label for={htmlFor}>{label}</label>
        {:else}
          <span class="field-label">{label}</span>
        {/if}
      {/if}
      {#if mandatory && satisfied && !error}
        <span class="field-tag field-tag--satisfied" aria-hidden="true">✓</span>
      {:else if mandatory && !satisfied}
        <span class="field-tag field-tag--required">Required</span>
      {/if}
      {#if source}<span class="field-source">{source}</span>{/if}
      {#if error}
        <span class="field-error" title={error}>{error}</span>
      {:else if hint}
        <span class="field-hint muted">{hint}</span>
      {/if}
    </div>
    <div class="field-control">
      {@render children()}
    </div>
  {/if}
</div>
