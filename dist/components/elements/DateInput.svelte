<script lang="ts">
  import { persistToStorage } from '../../util/persistToStorage';

  // CONTRACT(Browser): with no max, Chrome's date box takes a six-digit year (202612).
  const LAST_FOUR_DIGIT_YEAR_DAY = '9999-12-31';

  interface Props {
    value: string;
    id?: string;
    name?: string;
    disabled?: boolean;
    required?: boolean;
    min?: string;
    max?: string;
    storageKey?: string;
    testid?: string;
    oninput?: (value: string) => void;
    onchange?: (value: string) => void;
  }

  let {
    value = $bindable(''),
    id,
    name,
    disabled = false,
    required = false,
    min,
    max = LAST_FOUR_DIGIT_YEAR_DAY,
    storageKey,
    testid,
    oninput,
    onchange,
  }: Props = $props();
</script>

<input
  type="date"
  {id}
  {name}
  {disabled}
  {required}
  {min}
  {max}
  data-testid={testid}
  bind:value
  class="date-input-field"
  oninput={(e) => oninput?.(e.currentTarget.value)}
  onchange={(e) => onchange?.(e.currentTarget.value)}
  use:persistToStorage={{
    key: storageKey,
    getValue: () => value,
    setValue: (v) => (value = v),
  }}
/>
