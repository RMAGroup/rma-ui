<script module lang="ts">
  export type StepperStepState = 'done' | 'active' | 'blocked' | 'upcoming';

  export interface StepperStep {
    label: string;
    sub?: string;
    note?: string;
    state: StepperStepState;
  }
</script>

<script lang="ts">
  import StatusMark from './StatusMark.svelte';
  import StatusText from './StatusText.svelte';
  import { captionParts } from './stepperCaption';
  import type { StatusKind } from '../../util/statusMarks';
  import type { ToneVariant } from '../../util/tone';

  interface Props {
    steps: StepperStep[];
  }

  let { steps }: Props = $props();

  const STATE_MARK: Record<StepperStepState, StatusKind> = {
    done: 'done',
    active: 'pending',
    blocked: 'changes',
    upcoming: 'draft',
  };

  const STATE_WORD: Record<StepperStepState, ToneVariant> = {
    done: 'muted',
    active: 'default',
    blocked: 'default',
    upcoming: 'muted',
  };

  function lineClasses(kind: 'before' | 'after', step: StepperStep, i: number, total: number) {
    const hidden = kind === 'before' ? i === 0 : i === total - 1;
    const done = kind === 'after' && step.state === 'done';
    return [
      'stepper-item__line',
      `stepper-item__line--${kind}`,
      hidden ? 'stepper-item__line--hidden' : '',
      done ? 'stepper-item__line--done' : '',
    ]
      .filter(Boolean)
      .join(' ');
  }
</script>

<div class="stepper">
  {#each steps as step, i (i)}
    <div class="stepper-item stepper-item--{step.state}">
      <div class="stepper-item__track">
        <span class={lineClasses('before', step, i, steps.length)}></span>
        <span class="stepper-item__point"><StatusMark mark={STATE_MARK[step.state]} /></span>
        <span class={lineClasses('after', step, i, steps.length)}></span>
      </div>
      <div class="stepper-item__text">
        <StatusText message={step.label} variant={STATE_WORD[step.state]} />
        {@render caption(step.sub)}
        {@render caption(step.note)}
      </div>
    </div>
  {/each}
</div>

{#snippet caption(text: string | undefined)}
  {#if text}
    <div class="stepper-item__sub" title={text}>{#each captionParts(text) as part, i (i)}{#if part.keep}<span class="stepper-item__nowrap">{part.text}</span>{:else}{part.text}{/if}{/each}</div>
  {/if}
{/snippet}
