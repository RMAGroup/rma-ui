<script lang="ts">
  import { persistToStorage } from '../../util/persistToStorage';

  interface Props {
    value: string;
    id?: string;
    placeholder?: string;
    disabled?: boolean;
    required?: boolean;
    rows?: number;
    maxlength?: number;
    storageKey?: string;
    testid?: string;
    oninput?: (value: string) => void;
    onchange?: (value: string) => void;
  }

  let {
    value = $bindable(''),
    id,
    placeholder,
    disabled = false,
    required = false,
    rows = 3,
    maxlength,
    storageKey,
    testid,
    oninput,
    onchange,
  }: Props = $props();
</script>

<textarea
  {id}
  {placeholder}
  {disabled}
  {required}
  {rows}
  {maxlength}
  data-testid={testid}
  bind:value
  class="textarea-field"
  oninput={(e) => oninput?.(e.currentTarget.value)}
  onchange={(e) => onchange?.(e.currentTarget.value)}
  use:persistToStorage={{
    key: storageKey,
    getValue: () => value,
    setValue: (v) => (value = v),
  }}
></textarea>
