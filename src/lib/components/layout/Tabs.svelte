<script module lang="ts">
  export type { TabItem, TabRouteConfig, TabsOrientation } from '$lib/navigation/tabs';
</script>

<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import { rmaUi } from '$lib/rmaUi';
  import Button from '$lib/components/elements/Button.svelte';
  import Icon from '$lib/components/icons/Icon.svelte';
  import MenuHeading from '$lib/components/header-and-nav/MenuHeading.svelte';
  import { formatNumber } from '$lib/util/formatNumber';
  import { tabsFoldKey, tabsMemoryKey, type TabItem, type TabRouteConfig, type TabsOrientation } from '$lib/navigation/tabs';

  // WHY: each tab is a sibling route to the same page; the last choice is stored by the route
  // pattern, so the same tab re-opens across instances of the same view.

  interface Props {
    storageId: string;
    tabs: TabItem[];
    activeTab?: TabItem | undefined;
    orientation?: TabsOrientation;
    collapsible?: boolean;
    isCollapsed?: boolean;
    routeBasePath?: string;
    tabRoutes?: TabRouteConfig;
    /** WHY: separate from `tabs`, so a caller whose counts change can pass a stable `tabs` array
     *  and the mount $effect (keyed on the `tabs` reference) does not re-run per count. */
    counts?: Record<string, number | null | undefined>;
    /** WHY: never persisted: only a user click writes the remembered tab, so following a deep link
     *  does not change what the plain page restores. */
    initialKey?: string;
    /** WHY: names what the tab column holds (Master Data), beside its collapse button, as vp-client's section menu does. */
    heading?: string;
  }

  let {
    tabs,
    activeTab = $bindable(),
    storageId,
    orientation = 'horizontal',
    collapsible = false,
    isCollapsed = $bindable(false),
    routeBasePath,
    tabRoutes,
    counts,
    initialKey,
    heading,
  }: Props = $props();

  // WHY: the pathname arrives percent-encoded while routeBasePath is built from raw record numbers, so
  // both sides are compared decoded.
  let currentPath = $derived.by(() => {
    try {
      return decodeURIComponent(rmaUi().router.pathname());
    } catch {
      return rmaUi().router.pathname();
    }
  });

  let hasGroups = $derived(tabs.some((t) => t.group !== undefined));
  let memoryKey = $derived(tabsMemoryKey(storageId, routeBasePath));

  const startsGroup = (i: number): boolean => i === 0 || tabs[i].group !== tabs[i - 1].group;
  const endsGroup = (i: number): boolean => i === tabs.length - 1 || tabs[i].group !== tabs[i + 1].group;

  function handleTabClick(tab: TabItem) {
    initialKeyActive = false;
    activeTab = tab;

    if (routeBasePath && tabRoutes) {
      const cleanSuffix = (tabRoutes[tab.key] || '').replace(/^\//, '');
      const targetRoute = cleanSuffix ? `${routeBasePath}/${cleanSuffix}` : routeBasePath;
      rmaUi().router.navigate(targetRoute);
    }
    localStorage.setItem(memoryKey, tab.key);
  }

  // WHY: manual activation: arrows move focus and only Enter/Space commits, since activating on every
  // arrow would fire a navigation and a query per tab passed over. DOM focus is the cursor.
  let tabsEl = $state<HTMLDivElement>();

  function moveFocus(delta: number) {
    const buttons = [...(tabsEl?.querySelectorAll('.tab') ?? [])] as HTMLElement[];
    const current = buttons.indexOf(document.activeElement as HTMLElement);
    if (current < 0) return;
    buttons[Math.min(Math.max(current + delta, 0), buttons.length - 1)]?.focus();
  }

  function handleTabKeydown(e: KeyboardEvent) {
    const [back, forward] = orientation === 'vertical' ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
    if (e.key === back) {
      e.preventDefault();
      moveFocus(-1);
    } else if (e.key === forward) {
      e.preventDefault();
      moveFocus(1);
    }
  }

  function getActiveTabFromRoute(path: string): TabItem | undefined {
    if (!routeBasePath || !tabRoutes) return undefined;
    for (const [tabKey, routeSuffix] of Object.entries(tabRoutes)) {
      const cleanSuffix = routeSuffix.replace(/^\//, '');
      if (cleanSuffix !== '' && path.startsWith(`${routeBasePath}/${cleanSuffix}`)) {
        return tabs.find((tab) => tab.key === tabKey);
      }
    }
    return undefined;
  }

  function getActiveTabFromStorage(): TabItem | undefined {
    const storedTabKey = localStorage.getItem(memoryKey);
    return storedTabKey ? tabs.find((tab) => tab.key === storedTabKey) : undefined;
  }

  function getDefaultTab(): TabItem | undefined {
    const defaultTabKey = tabRoutes ? Object.entries(tabRoutes).find(([, suffix]) => suffix === '')?.[0] : undefined;
    return tabs.find((tab) => tab.key === defaultTabKey) ?? tabs[0];
  }

  // WHY: setActiveTab() re-runs (the effect and onMount both call it), so the deep-link key is held
  // until a tab click or a path change.
  let initialKeyActive = true;
  let lastPath = '';

  function setActiveTab() {
    if (currentPath !== lastPath) {
      if (lastPath !== '') initialKeyActive = false;
      lastPath = currentPath;
    }
    const fromKey = initialKeyActive && initialKey ? tabs.find((t) => t.key === initialKey) : undefined;
    const fromRoute = getActiveTabFromRoute(currentPath);
    const onBarePath = !routeBasePath || currentPath === routeBasePath;
    const fromStorage = onBarePath ? getActiveTabFromStorage() : undefined;
    const selected = fromKey ?? fromRoute ?? fromStorage ?? getDefaultTab();
    if (selected && selected.key !== activeTab?.key) activeTab = selected;
  }

  $effect(() => {
    // WHY: the bare reads make the effect re-run when any of them changes.
    routeBasePath;
    tabRoutes;
    tabs;
    storageId;
    currentPath;
    untrack(setActiveTab);
  });

  // WHY: a tab reached by its address can sit below the fold of a long vertical list. Centred, not
  // `nearest`: a banner that loads after it (read-only mode) pushes the list down and would clip it.
  // effect: reviewed - it only scrolls the tab list and writes no state, so it cannot cycle
  $effect(() => {
    const key = activeTab?.key;
    // WHY: read so a tab list that grows once the person's rights load scrolls again.
    tabs;
    if (!key || orientation !== 'vertical') return;
    void tick().then(() => tabsEl?.querySelector<HTMLElement>('.tab.active')?.scrollIntoView({ block: 'center' }));
  });

  function toggleCollapsed() {
    isCollapsed = !isCollapsed;
    localStorage.setItem(tabsFoldKey(storageId), String(isCollapsed));
  }

  onMount(() => {
    if (collapsible) isCollapsed = localStorage.getItem(tabsFoldKey(storageId)) === 'true';
    setActiveTab();
  });
</script>

<div class="tabs-container" class:tabs-container--collapsible={collapsible} class:tabs-container--collapsed={isCollapsed}>
  {#if collapsible || heading}
    <div class="tabs-head">
      {#if collapsible}
        <Button ungated size="xtra-small" iconOnly class="tabs-toggle" onclick={toggleCollapsed} title={isCollapsed ? 'Show the tabs' : 'Hide the tabs'}>
          {#snippet icon()}
            <Icon name={isCollapsed ? 'chevrons-right' : 'chevrons-left'} size={16} />
          {/snippet}
        </Button>
      {/if}
      {#if heading}<div class="tabs-head__title"><MenuHeading>{heading}</MenuHeading></div>{/if}
    </div>
  {/if}
  <div
    class="tabs"
    class:vertical={orientation === 'vertical'}
    class:horizontal={orientation === 'horizontal'}
    class:tabs--grouped={hasGroups}
    bind:this={tabsEl}
  >
    {#each tabs as tab, i (tab.key)}
      {#if orientation === 'vertical' && tab.group && startsGroup(i)}
        <MenuHeading>{tab.group}</MenuHeading>
      {/if}
      {@render tabButton(tab, i)}
    {/each}
  </div>
</div>

{#snippet tabButton(tab: TabItem, i: number)}
  <!-- button-size: own-class - a tab is sized by .tab -->
  <Button
    ungated
    class={['tab', { active: tab.key === activeTab?.key, 'tab--group-start': startsGroup(i), 'tab--group-end': endsGroup(i) }]}
    tabindex={tab.key === activeTab?.key ? 0 : -1}
    onclick={() => handleTabClick(tab)}
    onkeydown={handleTabKeydown}
  >
    <div class="tab-content" class:has-subtitle={!!tab.subtitle || counts?.[tab.key] != null}>
      <span class="tab-label">{tab.label}</span>
      {#if counts?.[tab.key] != null}
        <span class="md-count">{formatNumber(counts[tab.key] as number)}</span>
      {/if}
      {#if tab.subtitle}
        <span class="tab-subtitle">{tab.subtitle}</span>
      {/if}
    </div>
  </Button>
{/snippet}
