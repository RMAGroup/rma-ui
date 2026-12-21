<script lang="ts">
  import Button from '$lib/components/elements/Button.svelte';

  // WHY: role names arrive PascalCased, so they are split into words for display; idempotent on names
  // that are already spaced.

  interface Props {
    name: string;
    selected?: boolean;
    onclick?: () => void;
    testid?: string;
  }
  let { name, selected = false, onclick, testid }: Props = $props();

  const splitPascalCase = (s: string): string =>
    s
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');

  let label = $derived(splitPascalCase(name));
</script>

{#if onclick}
  <Button
    ungated
    size="xtra-small"
    class={['role-badge-toggle', { 'role-badge-toggle--selected': selected }]}
    {testid}
    {onclick}
  >{label}</Button>
{:else}
  <span class={['role-badge', { 'role-badge--selected': selected }]} data-testid={testid}>{label}</span>
{/if}
