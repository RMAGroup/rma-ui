<script module lang="ts">
  import type { StepMapDrawingName } from './StepMapDrawing.svelte';

  export interface StepMapColumn<C extends string = string> {
    id: C;
    label: string;
    drawing: StepMapDrawingName;
  }

  /** WHY: only what is drawn differently; why a step is done, and the words for it (`note`), are the app's. */
  export type StepMapStepState = 'done' | 'here' | 'by-app';

  export interface StepMapStep<S extends string = string> {
    id: S;
    title: string;
    note?: string | null;
    state?: StepMapStepState;
  }

  /** WHY: a person with nothing to do on a path still has a place on it, which says why. */
  export type StepMapCell<S extends string = string> = StepMapStep<S> | { gap: string };

  export interface StepMapRow<C extends string = string, S extends string = string> {
    id: string;
    label: string;
    /** WHY: by column, not in order, so a step cannot land under the wrong person and no place is left out. */
    cells: Record<C, StepMapCell<S>>;
    result: string;
    reached?: boolean;
  }
</script>

<script lang="ts" generics="C extends string, S extends string">
  import type { Snippet } from 'svelte';
  import Button from '$lib/components/elements/Button.svelte';
  import StepMapDrawing from '$lib/components/elements/StepMapDrawing.svelte';
  import Icon from '$lib/components/icons/Icon.svelte';
  import { pickThenShow } from '$lib/views/pickThenShow';

  // WHY: how a piece of work moves between people: a column per person, a row per path, a result at the end.
  // The words, what is done and what a step says when picked are the app's. Colour is only for progress
  // (green) and for where the reader is (blue), never for a person.

  interface Props {
    columns: readonly StepMapColumn<C>[];
    resultLabel: string;
    // WHY: NoInfer, so the ids come from `columns` and `rows` alone, and an unknown one is an error, not a wider type.
    rows: readonly StepMapRow<NoInfer<C>, S>[];
    selected?: NoInfer<S> | null;
    /** WHY: left off, the map is a picture: its steps are not buttons and do not look like them. */
    onpick?: (id: NoInfer<S>) => void;
    /** WHY: drawn under the map in the same card; what is in it, and in how many columns, is the app's. */
    detail?: Snippet;
  }

  let { columns, resultLabel, rows, selected = null, onpick, detail }: Props = $props();

  let detailElement = $state<HTMLElement>();
</script>

<div class="step-map" data-testid="step-map">
  <div class="step-map__paths">
    {@render heads()}
    {#each rows as row (row.id)}{@render path(row)}{/each}
  </div>
  {#if detail}<div class="step-map__detail" bind:this={detailElement} data-testid="step-map-detail">{@render detail()}</div>{/if}
</div>

{#snippet heads()}
  <div class="step-map__row step-map__heads">
    <span></span>
    {#each columns as column (column.id)}
      <div><StepMapDrawing name={column.drawing} />{column.label}</div>
    {/each}
    <div>{resultLabel}</div>
  </div>
{/snippet}

{#snippet path(row: StepMapRow<C, S>)}
  <div class="step-map__row" data-testid={`path-${row.id}`}>
    <h2 class="step-map__label">{row.label}</h2>
    {#each columns as column (column.id)}
      {@const cell = row.cells[column.id]}
      <div class={['step-map__cell', { 'step-map__cell--gap': 'gap' in cell }]}>
        {#if 'gap' in cell}<span class="step-map__gap">{cell.gap}</span>{:else}{@render step(cell, column.label)}{/if}
      </div>
    {/each}
    <div class="step-map__cell">
      <div class={['step-map__result', { 'step-map__result--reached': row.reached }]} data-testid={`result-${row.id}`}>
        <span class="step-map__tick"><Icon name="check" size={14} /></span>
        <span>{row.result}</span>
      </div>
    </div>
  </div>
{/snippet}

{#snippet step(cell: StepMapStep<S>, person: string)}
  {@const look = [cell.state && `step-map__step--${cell.state}`, { 'step-map__step--selected': cell.id === selected }]}
  {#if onpick}
    <Button ungated class={['step-map__step', look]} onclick={() => pickThenShow(cell.id, onpick, () => detailElement)} testid={`step-${cell.id}`}>{@render words(cell, person)}</Button>
  {:else}
    <div class={['step-map__step', 'step-map__step--picture', look]} data-testid={`step-${cell.id}`}>{@render words(cell, person)}</div>
  {/if}
{/snippet}

{#snippet words(cell: StepMapStep, person: string)}
  <span class="step-map__person">{person}</span>
  <span>{cell.title}</span>
  {#if cell.note}<span class="step-map__note">{cell.note}</span>{/if}
{/snippet}
