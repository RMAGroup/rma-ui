<script lang="ts">
  interface Props {
    label: string;
    onremove?: () => void;
    disabled?: boolean;
  }

  let { label, onremove, disabled = false }: Props = $props();
</script>

<span class="chip {disabled ? 'chip--disabled' : ''}">
  <span class="chip__label" title={label}>{label}</span>
  {#if onremove}
    <button
      type="button"
      class="chip-remove"
      disabled={disabled}
      title="Remove {label}"
      onclick={disabled ? undefined : onremove}
    >✕</button>
  {/if}
</span>
