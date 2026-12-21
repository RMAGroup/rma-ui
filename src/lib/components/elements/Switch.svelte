<script lang="ts">
  // WHY: the real <input type="checkbox"> stays in the DOM, visually hidden, so label click, Space
  // and Tab work natively.

  interface Props {
    checked: boolean;
    label?: string;
    disabled?: boolean;
    id?: string;
    testid?: string;
    onchange?: (checked: boolean) => void;
  }

  let {
    checked = $bindable(false),
    label,
    disabled = false,
    id,
    testid,
    onchange,
  }: Props = $props();
</script>

<label class={['switch-label', { disabled }]}>
  <input
    type="checkbox"
    class="switch-input"
    {id}
    {disabled}
    data-testid={testid}
    bind:checked
    onchange={(e) => onchange?.(e.currentTarget.checked)}
  />
  <span class="switch-track">
    <span class="switch-thumb"></span>
  </span>
  {#if label}
    <span class="switch-text">{label}</span>
  {/if}
</label>
