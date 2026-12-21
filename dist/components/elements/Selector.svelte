<script lang="ts" generics="V extends string | number">
  // WHY: a custom listbox, not a native <select> (see selectorHandler.svelte.ts). Its width comes
  // from a hidden `.selector-sizer` that stacks every label at the trigger's size, so the wrapper's
  // max-content fits the widest option as a <select> would, with no JS measurement.

  import { overlayRegistry } from '../../util/overlayRegistry';
  import { persistToStorage } from '../../util/persistToStorage';
  import { rmaUi } from '../../rmaUi';
  import { SelectorHandler } from './selectorHandler.svelte';
  import StatusMark from './StatusMark.svelte';
  import type { MarkKind } from '../../util/statusMarks';

  function scrollSelectedIntoView(node: HTMLElement, highlighted: boolean) {
    if (highlighted) node.scrollIntoView({ block: 'nearest' });
    return {
      update(newHighlighted: boolean) {
        if (newHighlighted) node.scrollIntoView({ block: 'nearest' });
      },
    };
  }

  interface Props {
    items: { value: V; label: string; mark?: MarkKind; resting?: boolean }[];
    value: V | null;
    onchange?: (value: V | null) => void;
    disabled?: boolean;
    loading?: boolean;
    placeholder?: string;
    errorMessage?: string | null;
    id?: string;
    storageKey?: string;
    /** WHY: accepted for call-site compatibility but not rendered: the app uses no ARIA. */
    ariaLabel?: string;
    testid?: string;
    class?: string;
    size?: 'xtra-small' | 'small' | 'medium' | 'large';
    labelTitle?: boolean;
  }

  let {
    items,
    value,
    onchange,
    disabled = false,
    loading = false,
    placeholder,
    errorMessage = null,
    id,
    storageKey,
    testid,
    class: extraClass,
    size,
    labelTitle = false,
  }: Props = $props();

  const h = new SelectorHandler<V>();

  // WHY: a 'change' is dispatched after a selection so persistToStorage, which listens for native
  // input/change events, saves; a custom listbox has no native change event.
  let triggerEl: HTMLButtonElement | undefined;

  function emitChange(newValue: V | null) {
    onchange?.(newValue);
    triggerEl?.dispatchEvent(new Event('change'));
  }

  // WHY: 'medium' emits no class: inside a `.view-toolbar`, Button's `.view-toolbar button.medium`
  // rule (38px) would otherwise catch it.
  let sizeClass = $derived(size && size !== 'medium' ? size : null);

  $effect(() => { h.setItems(items, loading ? 'Loading…' : placeholder); });
  $effect(() => { h.setSelected(value); });

  // WHY: an effect with cleanup, not calls in the handler, so the decrement also runs on unmount.
  // Gated on the condition that renders the popup, not `h.open` alone: `disabled` or `loading`
  // can flip while open, and the registry would stay raised with nothing on screen, blocking every
  // bare-key shortcut.
  $effect(() => {
    if (!h.open || disabled || loading) return;
    overlayRegistry.increment();
    return () => overlayRegistry.decrement();
  });

  // WHY: closeOnRouteChange(), not close(), so this effect does not track `open` (see the handler).
  $effect(() => { void rmaUi().router.pathname(); h.closeOnRouteChange(); });

  $effect(() => {
    return () => h.destroy();
  });
</script>

<div class={['select-wrapper', 'selector-auto-width', extraClass].filter(Boolean).join(' ')}>
  <div class={['selector-sizer', sizeClass].filter(Boolean).join(' ')}>
    {#each h.items as item (item.value ?? '__placeholder__')}
      <span>{#if item.mark}<StatusMark mark={item.mark} label={item.label} />{:else}{item.label}{/if}</span>
    {/each}
  </div>

  <button
    bind:this={triggerEl}
    type="button"
    {id}
    data-testid={testid}
    title={labelTitle ? h.selectedItem?.label : undefined}
    class={['selector-trigger', sizeClass].filter(Boolean).join(' ')}
    disabled={disabled || loading}
    onclick={() => h.toggle()}
    onblur={() => h.handleBlur()}
    onkeydown={(e) => {
      const consumed = h.handleTriggerKeydown(e, emitChange);
      if (consumed) e.preventDefault();
    }}
    use:persistToStorage={{
      key: storageKey,
      getValue: () => (value == null ? '' : String(value)),
      setValue: (v) => onchange?.(items.find((i) => String(i.value) === v)?.value ?? null),
    }}
  >
    <span class="selector-trigger__label">
      {#if loading}
        Loading…
      {:else if h.selectedItem?.mark}
        <StatusMark mark={h.selectedItem.mark} label={h.selectedItem.label} />
      {:else}
        {h.selectedItem?.label ?? placeholder ?? h.items[0]?.label ?? ''}
      {/if}
    </span>
    <span class="selector-trigger__arrow">▾</span>
  </button>

  {#if h.open && !disabled && !loading}
    <ul class="selector-list">
      {#each h.items as item, i (item.value ?? '__placeholder__')}
        {@const isHighlighted = h.effectiveHighlightedIndex === i}
        <li>
          <button
            type="button"
            class={['selector-option', isHighlighted && 'selector-option--highlighted', item.value === h.selectedValue && 'selector-option--selected', item.resting && 'selector-option--resting']
              .filter(Boolean)
              .join(' ')}
            use:scrollSelectedIntoView={isHighlighted}
            onmousedown={(e) => {
              // WHY: stops the trigger's blur firing before the click selects.
              e.preventDefault();
              h.selectItem(item, emitChange);
            }}
          >{#if item.mark}<StatusMark mark={item.mark} label={item.label} />{:else}{item.label}{/if}</button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

{#if errorMessage}
  <span class="picker-error alert error">{errorMessage}</span>
{/if}
