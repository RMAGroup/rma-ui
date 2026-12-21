<script lang="ts">
  import { rmaUi, type MutationName } from '$lib/rmaUi';
  import Held from '$lib/components/elements/Held.svelte';
  import Panel from '$lib/components/elements/Panel.svelte';
  import Checklist from '$lib/components/elements/Checklist.svelte';
  import Flex from '$lib/components/elements/Flex.svelte';
  import Button from '$lib/components/elements/Button.svelte';
  import StatusText from '$lib/components/elements/StatusText.svelte';
  import ActionReasons from '$lib/components/elements/ActionReasons.svelte';
  import type { ChecklistItem } from '$lib/components/elements/checklist';

  // WHY: the note is hidden, its space kept, while an action on the record is unfinished: it would
  // speak of a click that has happened, and removing it would move everything under the checklist.

  interface Props {
    items: ChecklistItem[];
    operationName: MutationName;
    /** WHY: a form uses `disable`: its main action shows that it exists, with the permission tooltip. */
    unauthorizedBehavior?: 'hide' | 'disable';
    canSubmit: boolean;
    label: string;
    note?: string | null;
    /** WHY: why submit is off for this person, from the server's answer, printed under the button (ActionReasons). */
    reasons?: readonly string[];
    noteWarning?: boolean;
    onsubmit: () => void;
    title?: string;
    testid?: string;
    onjump?: (anchorId: string) => void;
  }

  let { items, operationName, unauthorizedBehavior = 'hide', canSubmit, label, note = null, noteWarning = false, reasons = [], onsubmit, title = 'Needed to submit', testid, onjump }: Props = $props();
</script>

<Panel {title}>
  <Flex direction="column" gap="medium" alignItems="start">
    <Checklist {items} {testid} {onjump} />
    <Button type="primary" size="small" {operationName} {unauthorizedBehavior} reasonShown={reasons.length > 0} disabledWhenReadOnly disabled={!canSubmit} onclick={onsubmit}>{label}</Button>
    <ActionReasons {reasons} testid={testid ? `${testid}-reasons` : undefined} />
    {#if note}
      <Held held={rmaUi().access.afterAction.locked}><StatusText message={note} variant={noteWarning ? 'warning' : 'muted'} /></Held>
    {/if}
  </Flex>
</Panel>
