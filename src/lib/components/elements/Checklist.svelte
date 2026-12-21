<script lang="ts">
  import Held from './Held.svelte';
  import StatusMark from './StatusMark.svelte';
  import Button from './Button.svelte';
  import type { ChecklistItem } from './checklist';

  interface Props {
    items: ChecklistItem[];
    testid?: string;
    onjump?: (anchorId: string) => void;
  }

  let { items, testid, onjump }: Props = $props();
</script>

<ul class="checklist" data-testid={testid}>
  {#each items as item (item.key)}
    <li class="checklist__item" data-done={item.done} data-testid={testid ? `${testid}-${item.key}` : undefined}>
      <Held held={!!item.held}>
        {#if !item.done && item.section && onjump}
          {@const target = item.section}
          <span class="checklist__line">
            <StatusMark mark="draft" />
            <Button ungated type="link" size="small" onclick={() => onjump(target)}>{item.label}</Button>
          </span>
        {:else}
          <StatusMark mark={item.done ? 'done' : 'draft'} label={item.label} />
        {/if}
        {#if item.note}
          <span class="checklist__note muted">{item.note}</span>
        {/if}
      </Held>
    </li>
  {/each}
</ul>
