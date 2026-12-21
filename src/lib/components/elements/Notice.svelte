<script lang="ts">
  import type { Snippet } from 'svelte';
  import StatusMark from '$lib/components/elements/StatusMark.svelte';
  import type { MarkKind } from '$lib/util/statusMarks';

  // WHY: the one component that emits `.panel-notice`, so a restyle is a change here and in elements.css.

  interface Props {
    severity: 'alert' | 'warning' | 'fyi' | 'success';
    headline?: string;
    mark?: MarkKind;
    stack?: boolean;
    testid?: string;
    target?: string;
    children?: Snippet;
    actions?: Snippet;
  }

  let { severity, headline, mark, stack = false, testid, target, children, actions }: Props = $props();
</script>

<!-- INVARIANT(validate-component-classes.ts): each class is a literal, so the validator sees every one the component emits. -->
<div
  class={[
    'panel-notice',
    {
      'panel-notice--alert': severity === 'alert',
      'panel-notice--warning': severity === 'warning',
      'panel-notice--fyi': severity === 'fyi',
      'panel-notice--success': severity === 'success',
      'panel-notice--stack': stack,
    },
  ]}
  data-testid={testid}
  data-dashboard-target={target}
>
  {#if mark}<span class="panel-notice__icon"><StatusMark {mark} /></span>{/if}
  {#if headline}
    <div class="panel-notice__body">
      <strong class="panel-notice__headline">{headline}</strong>
      {#if children}<span class="panel-notice__details">{@render children()}</span>{/if}
    </div>
  {:else if children}
    {@render children()}
  {/if}
  {#if actions}<span class="panel-notice__actions">{@render actions()}</span>{/if}
</div>
