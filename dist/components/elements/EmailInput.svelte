<script lang="ts">
  interface Props {
    value: string;
    id?: string;
    placeholder?: string;
    disabled?: boolean;
    class?: string;
    inlineError?: boolean;
    oninput?: (value: string) => void;
    onchange?: (value: string) => void;
  }

  let {
    value = $bindable(),
    id,
    placeholder,
    disabled = false,
    class: className,
    inlineError = true,
    oninput,
    onchange,
  }: Props = $props();

  let inputEl = $state<HTMLInputElement | null>(null);
  let isInvalid = $state(false);

  function handleInput(e: InputEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    const v = e.currentTarget.value;
    // WHY: an empty field is the Required tag's job, so only content is flagged.
    isInvalid = v.length > 0 && e.currentTarget.validity.typeMismatch;
    oninput?.(v);
  }
</script>

<input
  bind:this={inputEl}
  type="email"
  {id}
  {placeholder}
  {disabled}
  bind:value
  class={['text-input-field', className].filter(Boolean).join(' ')}
  oninput={handleInput}
  onchange={(e) => onchange?.(e.currentTarget.value)}
/>
{#if isInvalid && inlineError}
  <span class="email-input-error">Enter a valid email address</span>
{/if}
