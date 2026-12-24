<script lang="ts">
  import type { Snippet } from 'svelte';
  import Count from '$lib/components/elements/Count.svelte';
  import Button from '$lib/components/elements/Button.svelte';
  import Checkbox from '$lib/components/elements/Checkbox.svelte';
  import Combobox from '$lib/components/elements/Combobox.svelte';
  import DateInput from '$lib/components/elements/DateInput.svelte';
  import Selector from '$lib/components/elements/Selector.svelte';
  import Stack from '$lib/components/elements/Stack.svelte';
  import StatusText from '$lib/components/elements/StatusText.svelte';
  import TextInput from '$lib/components/elements/TextInput.svelte';
  import CommandPanel from './CommandPanel.svelte';
  import ListDownloadButton from './ListDownloadButton.svelte';
  import ListTitle from './ListTitle.svelte';
  import SlideoutPanel from './SlideoutPanel.svelte';
  import { choicesOnBar, foldLabel, offeredFacets, withWrap, wrapsOntoTwoLines, type WrapWidths } from './filterBar';
  import { ANY_DAYS, CHOSEN_DAYS, dayChoiceItems, dayChoiceOf, dayPresets } from './dayPresets';
  import type { FacetView, TickCount } from '$lib/reactiveQueryHandlers/listNarrowing';
  import { formatNumber } from '$lib/util/formatNumber';
  import type { ListCount } from '$lib/reactiveQueryHandlers/listCount';
  import type { TableFilterView } from '$lib/views/tableFilterView';

  // WHY: title, count, box, then the dropdowns, from the left, so the eye lands on the box; Reset and
  // Download sit at the right edge. The count is laid out at its widest and Reset is laid out at rest,
  // both hidden, so nothing left of the box moves while a person types. A narrow bar folds the
  // dropdowns into one button whenever they would wrap, so the bar stays one line.

  interface Props {
    filter: TableFilterView;
    testid: string;
    placeholder: string;
    ondownload: () => void;
    title?: string;
    /** WHY: what the list holds when it is cut ("Newest 500 of 5,121 shipments"), muted after the title. */
    subtitle?: string;
    notice?: string;
    /** WHY: the bar is a side panel's header, so it ends with the panel's close button. */
    onclose?: () => void;
    /** WHY: the page's own list takes the F shortcut; a table inside a panel never does. */
    pageFilter?: boolean;
    /** WHY: a back link to the page a list was opened from comes before the title. */
    before?: Snippet;
    /** WHY: a page's help button sits beside its title, as on a page with its own toolbar. */
    help?: Snippet;
    /** WHY: the page's one primary action, last on its title line, as on a page with its own toolbar. */
    trailing?: Snippet;
    /** WHY: a page's own control that asks the server another question (a date window), after the choices. */
    extra?: Snippet;
  }

  let { filter, testid, placeholder, ondownload, title, subtitle, notice, onclose, pageFilter = false, before, help, trailing, extra }: Props = $props();

  let bar = $state<HTMLElement>();
  let barWidth = $state(0);
  let barHeight = $state(0);
  let wrapSeen = $state<WrapWidths>({ key: '', at: [] });
  let showFolded = $state(false);
  let choosingDays = $state(false);
  const facets = $derived(offeredFacets(filter.facetViews));
  const ticks = $derived(filter.ticks ?? []);
  const days = $derived(filter.days ?? null);
  const message = $derived(notice || filter.downloadError);
  const presets = $derived(days ? dayPresets(days.ahead, new Date()) : []);
  const dayChoice = $derived(days ? (choosingDays ? CHOSEN_DAYS : dayChoiceOf(presets, days.from, days.to)) : ANY_DAYS);
  // WHY: the choices fold from the end: the day range first, then the ticks, then the dropdowns.
  const choiceCount = $derived(facets.length + ticks.length + (days ? 1 : 0));
  const foldKey = $derived(`${facets.map((f) => f.key).join()}|${ticks.map((t) => t.key).join()}|${days ? dayChoice === CHOSEN_DAYS : ''}|${title ?? ''}|${subtitle ?? ''}|${message ?? ''}`);
  const shown = $derived(choicesOnBar(wrapSeen, foldKey, choiceCount, barWidth));
  const facetsOnBar = $derived(facets.slice(0, shown));
  const facetsFolded = $derived(facets.slice(shown));
  const ticksOnBar = $derived(ticks.slice(0, Math.max(0, shown - facets.length)));
  const ticksFolded = $derived(ticks.slice(Math.max(0, shown - facets.length)));
  const daysOnBar = $derived(shown > facets.length + ticks.length);
  const folded = $derived(shown < choiceCount);

  const LINE_ITEMS = ':scope > :not(.filter-bar__controls), .filter-bar__controls > :not(.filter-bar__end), .filter-bar__end > *';

  // WHY: the bar's height is read so a wrap that comes without a width change (fonts, a late count) is measured too.
  // effect: reviewed - each wrap seen folds one more choice; it stops when the bar fits or none is left
  $effect(() => {
    if (!bar || shown === 0 || barWidth === 0 || barHeight === 0) return;
    const boxes = [...bar.querySelectorAll(LINE_ITEMS)].map((el) => el.getBoundingClientRect());
    if (wrapsOntoTwoLines(boxes)) wrapSeen = withWrap(wrapSeen, foldKey, shown, barWidth);
  });

  // WHY: always both numbers, as "30 changes" becomes "12 of 30 changes" on the first key typed.
  const reserveText = ({ shown, total, noun }: ListCount): string => `${formatNumber(shown)} of ${formatNumber(total)} ${noun?.many ?? ''}`.trim();

  function chooseDays(choice: string | null): void {
    if (!filter.setDays) return;
    choosingDays = choice === CHOSEN_DAYS;
    if (choice === CHOSEN_DAYS) return;
    const preset = presets.find((p) => p.value === choice);
    filter.setDays(preset?.from ?? '', preset?.to ?? '');
  }
</script>

<div class={['filter-bar', title && 'filter-bar--titled']} data-testid={`${testid}-toolbar`} bind:clientWidth={barWidth} bind:clientHeight={barHeight} bind:this={bar}>
  {#if before}{@render before()}{/if}
  {#if title}<ListTitle {title} inPanel={!!onclose} />{/if}
  {#if help}{@render help()}{/if}
  {#if subtitle}<span class="filter-bar__subtitle">{subtitle}</span>{/if}
  {@render count()}
  {#if message}<StatusText {message} variant="danger" />{/if}
  <span class="filter-bar__controls">
    <TextInput
      type="text"
      {placeholder}
      title={placeholder}
      name={`${testid}-text`}
      testid={`${testid}-text`}
      bind:value={filter.text}
      filterFocusTarget={pageFilter}
      clearable
    />
    {@render choices(facetsOnBar, ticksOnBar, daysOnBar)}
    {#if folded}
      <Button ungated size="small" testid={`${testid}-more`} onclick={() => (showFolded = true)}>{foldLabel(facetsFolded, daysOnBar ? null : days, ticksFolded)}</Button>
    {/if}
    {#if extra}{@render extra()}{/if}
    <span class="filter-bar__end">
      <Button
        ungated
        type="link"
        size="small"
        class={['filter-bar__reset', !filter.isNarrowed && 'filter-bar__reset--resting']}
        testid={`${testid}-reset`}
        onclick={() => {
          choosingDays = false;
          filter.clear();
        }}
      >Reset</Button>
      <ListDownloadButton {filter} testid={`${testid}-download`} {ondownload} />
      {#if trailing}{@render trailing()}{/if}
      {#if onclose}
        <!-- button-size: own-class - the close button is sized by .filter-bar__close-button, as a side panel's close -->
        <Button ungated class="filter-bar__close-button" testid={`${testid}-close`} title="Close" onclick={onclose}>&times;</Button>
      {/if}
    </span>
  </span>
</div>

{#if folded}
  <SlideoutPanel width="var(--slideout-sm)" right={true} bind:show={showFolded} onclose={() => (showFolded = false)}>
    <CommandPanel title="Filters" cancelLabel="Close" onclose={() => (showFolded = false)}>
      {#snippet children()}
        <div class="filter-bar__folded"><Stack gap="sm">{@render choices(facetsFolded, ticksFolded, !daysOnBar)}</Stack></div>
      {/snippet}
    </CommandPanel>
  </SlideoutPanel>
{/if}

{#snippet count()}
  {#if filter.countNote}
    <span class={['filter-bar__count', !filter.countNote.showing && 'filter-bar__count--resting']}>{filter.countNote.text}</span>
  {:else}
    <span class="filter-bar__count">
      {#if filter.countReserve}<span class="filter-bar__count--resting" aria-hidden="true">{reserveText(filter.countReserve)}</span>{/if}
      <span data-testid={`${testid}-count`}>
        {#if filter.count}<Count value={filter.count.shown} total={filter.count.total} noun={filter.count.noun?.one} plural={filter.count.noun?.many} />{/if}
      </span>
    </span>
  {/if}
{/snippet}

{#snippet choices(list: FacetView[], tickList: TickCount[], withDays: boolean)}
  {#each list as facet (facet.key)}
    {#if facet.typed}
      <Combobox
        class="filter-bar__typed"
        testid={`${testid}-${facet.key}`}
        items={facet.items.map((i) => ({ value: i.value, code: '', label: i.label }))}
        value={facet.value}
        placeholder={facet.placeholder}
        showCode={false}
        onchange={(v) => filter.setFacet(facet.key, v === null ? null : String(v))}
      />
    {:else}
      <Selector
        class="filter-bar__choice"
        testid={`${testid}-${facet.key}`}
        items={facet.items}
        value={facet.value}
        placeholder={facet.placeholder}
        labelTitle
        onchange={(v) => filter.setFacet(facet.key, v === null ? null : String(v))}
      />
    {/if}
  {/each}
  {#each tickList as tick (tick.key)}
    <Checkbox
      label={tick.label}
      mark={tick.mark}
      count={tick.count}
      checked={tick.checked}
      name={`${testid}-tick-${tick.key}`}
      testid={`${testid}-tick-${tick.key}`}
      onchange={(on) => filter.setTick?.(tick.key, on)}
    />
  {/each}
  {#if withDays && days && filter.setDays}
    {@const setDays = filter.setDays}
    <span class="filter-bar__days" data-testid={`${testid}-days`}>
      <span class="filter-bar__days-label">{days.label}</span>
      <Selector
        class="filter-bar__choice"
        testid={`${testid}-days-choice`}
        items={dayChoiceItems(presets)}
        value={dayChoice}
        onchange={chooseDays}
      />
      {#if dayChoice === CHOSEN_DAYS}
        <DateInput name={`${testid}-from`} testid={`${testid}-from`} value={days.from} max={days.to || undefined} onchange={(v) => setDays(v, days.to)} />
        <span class="filter-bar__days-dash">–</span>
        <DateInput name={`${testid}-to`} testid={`${testid}-to`} value={days.to} min={days.from || undefined} onchange={(v) => setDays(days.from, v)} />
      {/if}
    </span>
    {#if days.reversed}<StatusText message="The first day is after the last" variant="danger" />{/if}
  {/if}
{/snippet}
