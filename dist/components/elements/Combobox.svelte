<script lang="ts">
  import { floatingPosition } from '../../util/floatingPosition';
  import { keepPanelOpenOnThisEscape } from '../../util/slideoutEscape';
  import StatusMark from './StatusMark.svelte';
  import { ComboboxHandler, fullTextOf, type ComboboxItem } from './comboboxHandler.svelte';

  function scrollSelectedIntoView(node: HTMLElement, highlighted: boolean) {
    if (highlighted) node.scrollIntoView({ block: 'nearest' });
    return {
      update(newHighlighted: boolean) {
        if (newHighlighted) node.scrollIntoView({ block: 'nearest' });
      },
    };
  }

  interface Props<V> {
    items: ComboboxItem<V>[];
    value: V | null;
    disabled?: boolean;
    placeholder?: string;
    loading?: boolean;
    allowFreeText?: boolean;
    clearAfterSelect?: boolean;
    showCode?: boolean;
    /** WHY: the items come matched and ranked by a server search, so they are shown as given. */
    searched?: boolean;
    /** WHY: for a list with always one entry chosen (a filter type): it opens on every entry and has no clear button. */
    choice?: boolean;
    /** WHY: free text with entries on offer (the invoice numbers another system holds): it opens on every entry and
     *  never needs one. With no entries it is a plain text box, and entries may come later without a new input. */
    suggests?: boolean;
    /** WHY: names the box for a screen reader and as its tooltip; the shared name "Search" says nothing beside other boxes. */
    label?: string;
    /** WHY: the chosen entry, for its label when a searched list does not hold it. */
    selectedItem?: ComboboxItem<V> | null;
    id?: string;
    /** WHY: named so the browser reports no unnamed field. */
    name?: string;
    size?: 'xtra-small' | 'small' | 'medium' | 'large';
    testid?: string;
    class?: string;
    onchange?: (value: V | null) => void;
    /** WHY: lets a caller fetch its items from the server as the person types. */
    oninput?: (text: string) => void;
    /** WHY: lets a searched list load its first entries before anything is typed. */
    onfocus?: () => void;
  }

  let {
    items,
    value,
    disabled = false,
    placeholder = '— select —',
    loading = false,
    allowFreeText = false,
    clearAfterSelect = false,
    showCode = true,
    searched = false,
    choice = false,
    suggests = false,
    label,
    selectedItem = null,
    id,
    name,
    size,
    testid,
    class: extraClass,
    onchange,
    oninput,
    onfocus,
  }: Props<any> = $props();

  // WHY: allowFreeText, clearAfterSelect, showCode, searched, choice and suggests are fixed per mount, not reactive.
  const h = new ComboboxHandler<any>({ allowFreeText, clearAfterSelect, showCode, searched, choice, suggests });

  let box: HTMLInputElement | undefined;

  // WHY: a list wider than its box may cover what is beside it, so names are read whole; it moves left
  // or above the box only when the window has no room.
  const besideBox = (node: HTMLElement) =>
    floatingPosition(node, {
      referenceEl: box!,
      placement: 'bottom-start',
      offset: 0,
      positionedClass: 'combobox-list--positioned',
      atLeastReferenceWidth: true,
    });

  const shownMark = $derived(h.inputText === h.selectedLabel ? h.selectedItem?.mark : undefined);

  // WHY: Math.random() is safe: a presentational id for aria-controls, created once, not a key or
  // a domain id.
  const listboxId = `combobox-list-${Math.random().toString(36).slice(2, 9)}`;

  $effect(() => { h.setItems(items); });
  $effect(() => { h.setSelected(value); });
  $effect(() => { h.setKnownSelectedItem(selectedItem); });

  const isPlainText = $derived(suggests && items.length === 0);
  const canClear = $derived(!isPlainText && (h.allowFreeText ? h.inputText !== '' : h.selectedValue !== null) && !disabled && !choice);

  // WHY: free text already open leaves the caret to the person, who may be correcting what the box holds.
  const pressSelectsText = () => !isPlainText && ((h.opensOnEveryEntry && !h.open) || (choice && h.showsEveryEntry));

  // CONTRACT(Browser): the box keeps the focus after a choice, so a second press brings no focus event;
  // and the browser's own handling of a press puts a caret in the text, so a letter typed at once would
  // join the chosen entry's label instead of replacing it.
  function openWithTextSelected(e: MouseEvent & { currentTarget: HTMLInputElement }) {
    if (e.button !== 0 || !pressSelectsText()) return;
    e.preventDefault();
    e.currentTarget.focus();
    if (!h.open) h.handleFocus();
    e.currentTarget.select();
  }

  // WHY: the timer lets the box take its new text first; typing may have begun by then.
  function selectOnceTextIsSet(input: HTMLInputElement) {
    if (pressSelectsText()) setTimeout(() => pressSelectsText() && input.select());
  }
</script>

<div data-testid={testid} class="combobox-wrapper{extraClass ? ` ${extraClass}` : ''}{canClear ? ' combobox-wrapper--has-clear' : ''}{choice ? ' combobox-wrapper--choice' : ''}{shownMark ? ' combobox-wrapper--marked' : ''}">
  {#if shownMark}<span class="combobox-mark"><StatusMark mark={shownMark} /></span>{/if}
  <input
    bind:this={box}
    type="text"
    role={isPlainText ? undefined : 'combobox'}
    {id}
    {name}
    class={['combobox-input', size]}
    value={h.inputText}
    {disabled}
    placeholder={loading ? 'Loading…' : placeholder}
    aria-label={label ?? (id ? undefined : 'Search')}
    title={label}
    aria-autocomplete={isPlainText ? undefined : 'list'}
    aria-expanded={isPlainText ? undefined : h.open}
    aria-haspopup={isPlainText ? undefined : 'listbox'}
    aria-controls={isPlainText ? undefined : listboxId}
    autocomplete="off"
    oninput={(e) => {
      h.handleInput(e.currentTarget.value);
      oninput?.(e.currentTarget.value);
    }}
    onfocus={(e) => {
      h.handleFocus();
      if (h.opensOnEveryEntry && !isPlainText) e.currentTarget.select();
      onfocus?.();
    }}
    onmousedown={openWithTextSelected}
    onblur={() => h.handleBlur(h.allowFreeText ? (v) => onchange?.(v) : undefined)}
    onkeydown={(e) => {
      if (isPlainText) return;
      const consumed = h.handleKeydown(e, (v) => onchange?.(v));
      if (!consumed) return;
      e.preventDefault();
      if (e.key === 'Escape') keepPanelOpenOnThisEscape();
      // WHY: suggested text is the person's own, so a key that closes the list leaves the caret in it.
      if (!suggests) selectOnceTextIsSet(e.currentTarget);
    }}
  />

  {#if canClear}
    <button
      type="button"
      class="combobox-clear"
      aria-label="Clear selection"
      tabindex="-1"
      onmousedown={(e) => {
        // WHY: stops the input's blur firing before the clear completes.
        e.preventDefault();
        h.clear((v) => onchange?.(v));
      }}
    >×</button>
  {/if}

  {#if h.open && !disabled && h.filtered.length > 0}
    <ul id={listboxId} class="combobox-list" role="listbox" use:besideBox>
      {#each h.filtered as item, i (item.value)}
        {@const isHighlighted = h.effectiveHighlightedIndex === i}
        {@const codeSegs = h.highlightSegments(item.code)}
        {@const labelSegs = h.highlightSegments(item.label)}
        {@const sublabelSegs = item.sublabel ? h.highlightSegments(item.sublabel) : null}
        <li
          class="combobox-option{isHighlighted ? ' combobox-option--highlighted' : ''}{showCode ? '' : ' combobox-option--no-code'}{item.resting ? ' combobox-option--resting' : ''}"
          role="option"
          aria-selected={item.value === h.selectedValue}
          title={fullTextOf(item, showCode)}
          use:scrollSelectedIntoView={isHighlighted}
          onmousedown={(e) => {
            // WHY: stops the input's blur firing before the click selects.
            e.preventDefault();
            h.selectItem(item, (v) => onchange?.(v));
            if (box) selectOnceTextIsSet(box);
          }}
        >
          {#if showCode}<span class="combobox-option__code">{#if codeSegs}{codeSegs.before}<strong class="combobox-match">{codeSegs.match}</strong>{codeSegs.after}{:else}{item.code}{/if}</span>{/if}
          <span class="combobox-option__label">{#if item.mark}<StatusMark mark={item.mark} />{' '}{/if}{#if labelSegs}{labelSegs.before}<strong class="combobox-match">{labelSegs.match}</strong>{labelSegs.after}{:else}{item.label}{/if}</span>
          {#if item.sublabel}
            <span class="combobox-option__sublabel">{#if sublabelSegs}{sublabelSegs.before}<strong class="combobox-match">{sublabelSegs.match}</strong>{sublabelSegs.after}{:else}{item.sublabel}{/if}</span>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}

  {#if h.open && !disabled && h.filtered.length === 0 && !loading && !suggests}
    <div class="combobox-list combobox-empty" role="status" use:besideBox>No matches</div>
  {/if}
</div>
