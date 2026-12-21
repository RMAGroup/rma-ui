<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    direction?: 'row' | 'column';
    justifyContent?: 'start' | 'end' | 'center' | 'space-between' | 'space-around';
    alignItems?: 'start' | 'end' | 'center' | 'stretch' | 'baseline';
    gap?: 'none' | 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large';
    wrap?: boolean;
    inline?: boolean;
    children: Snippet;
    class?: string;
  }

  let {
    direction = 'row',
    justifyContent,
    alignItems,
    gap = 'medium',
    wrap = false,
    inline = false,
    children,
    class: className,
  }: Props = $props();

  const classes = $derived(
    [
      'flex',
      `flex--${direction}`,
      `flex--gap-${gap}`,
      justifyContent ? `flex--justify-${justifyContent}` : '',
      alignItems ? `flex--align-${alignItems}` : '',
      wrap ? 'flex--wrap' : '',
      inline ? 'flex--inline' : '',
      className ?? '',
    ]
      .filter(Boolean)
      .join(' '),
  );
</script>

<div class={classes}>{@render children()}</div>
