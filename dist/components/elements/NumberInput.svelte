<script lang="ts">
  // WHY: Number('') is 0, so '' and NaN are treated as null explicitly; persistToStorage restores
  // only when the value is null.

  import { persistToStorage } from '../../util/persistToStorage';

  interface Props {
    value: number | null;
    id?: string;
    name?: string;
    placeholder?: string;
    disabled?: boolean;
    required?: boolean;
    min?: number;
    max?: number;
    step?: number;
    storageKey?: string;
    testid?: string;
    oninput?: (value: number | null) => void;
    onchange?: (value: number | null) => void;
  }

  let {
    value = $bindable(null),
    id,
    name,
    placeholder,
    disabled = false,
    required = false,
    min,
    max,
    step,
    storageKey,
    testid,
    oninput,
    onchange,
  }: Props = $props();

  function parseNumber(raw: string): number | null {
    if (raw === '' || raw === null || raw === undefined) return null;
    const n = Number(raw);
    return Number.isNaN(n) ? null : n;
  }
</script>

<input
  type="number"
  {id}
  {name}
  {placeholder}
  {disabled}
  {required}
  {min}
  {max}
  {step}
  data-testid={testid}
  value={value ?? ''}
  class="number-input-field"
  oninput={(e) => {
    const parsed = parseNumber(e.currentTarget.value);
    value = parsed;
    oninput?.(parsed);
  }}
  onchange={(e) => {
    const parsed = parseNumber(e.currentTarget.value);
    value = parsed;
    onchange?.(parsed);
  }}
  use:persistToStorage={{
    key: storageKey,
    getValue: () => String(value ?? ''),
    setValue: (v) => {
      if (value === null) {
        value = parseNumber(v);
      }
    },
  }}
/>
