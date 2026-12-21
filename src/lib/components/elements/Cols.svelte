<script lang="ts">
  import type { Snippet } from 'svelte';

  // WHY: minmax(max(MIN, (100% - (MAX-1)*GAP) / MAX), 1fr) fills exactly MAX columns when wide and
  // lets auto-fit collapse to what fits at MIN when narrow. The gap is the same token `.cols` uses in
  // elements.css, so the two cannot drift.

  interface Props {
    max?: 1 | 2 | 3 | 4;
    min?: string;
    gap?: 'default' | 'sm';
    /**
     * WHY: only correct with `max={2}`: the rule (`.cols--fill > :last-child:nth-child(odd)`) assumes
     * two columns, so `fill` is ignored for any other `max` rather than throwing a shared cell onto a
     * row of its own.
     */
    fill?: boolean;
    children: Snippet;
  }
  let { max = 2, min = '280px', gap = 'default', fill = false, children }: Props = $props();

  const style = $derived.by(() => {
    const colGap = gap === 'sm' ? 'var(--cols-gap-sm)' : 'var(--space-xl)';
    return `grid-template-columns: repeat(auto-fit, minmax(max(${min}, calc((100% - ${max - 1} * ${colGap}) / ${max})), 1fr))`;
  });
</script>

<div class={['cols', gap === 'sm' && 'cols--gap-sm', fill && max === 2 && 'cols--fill']} {style}>{@render children()}</div>
