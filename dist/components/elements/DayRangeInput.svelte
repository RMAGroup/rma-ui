<script lang="ts">
  import TextInput from './TextInput.svelte';
  import { DAY_FORMAT, tidyDay } from '../../util/dayText';

  interface Props {
    from: string;
    to: string;
    name: string;
    testid?: string;
    onchange: (from: string, to: string) => void;
    onenter?: () => void;
  }

  let { from, to, name, testid = name, onchange, onenter }: Props = $props();

  function submitOnEnter(e: KeyboardEvent): void {
    if (e.key !== 'Enter') return;
    onchange(tidyDay(from), tidyDay(to));
    onenter?.();
  }
</script>

<span class="day-range" data-testid={testid}>
  {@render day('From', 'from', from, (text) => onchange(text, to))}
  <span class="day-range__to">to</span>
  {@render day('To', 'to', to, (text) => onchange(from, text))}
</span>

{#snippet day(title: string, end: 'from' | 'to', value: string, change: (text: string) => void)}
  <!-- ui-copy: reviewed - the format is the box's only label on a one-line bar -->
  <TextInput
    class="day-range__day"
    name={`${name}-${end}`}
    testid={`${testid}-${end}`}
    {title}
    placeholder={DAY_FORMAT}
    maxlength={10}
    {value}
    oninput={change}
    onchange={(text) => change(tidyDay(text))}
    onkeydown={submitOnEnter}
  />
{/snippet}
