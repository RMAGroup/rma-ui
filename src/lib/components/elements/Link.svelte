<script lang="ts" generics="U extends AppPath = ResolvedAppPath">
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';
  import { rmaUi, type AppPath, type AppPathParams, type LinkSearch, type ResolvedAppPath } from '$lib/rmaUi';
  import Icon from '$lib/components/icons/Icon.svelte';
  import type { IconName } from '$lib/components/icons/Icon.svelte';
  import { detailKindInfo, type DetailKind } from '$lib/components/layout/detailKinds';

  // WHY: a null `path` renders plain text, so callers pass a conditional path instead of wrapping
  // Link in {#if}. A gated page the user may not open is not navigable either
  // (rmaUi().router.canOpen), so no link leads to a page the menus hide.

  type Props = {
    path?: U | null | undefined;
    /** WHY: a caller with a route uses `path`, so the route stays compile-time checked. */
    href?: string | null;
    keepScroll?: boolean;
    children?: Snippet;
    text?: string;
    class?: ClassValue;
    variant?: 'open' | 'related';
    kind?: DetailKind;
    /** WHY: a labelled link that leads with an icon, as the Guide link on Home does. */
    icon?: IconName;
    testid?: string;
    title?: string;
    search?: LinkSearch;
    /** WHY: lands on a section or row of the target page, without the leading '#'. */
    hash?: string;
    onclick?: () => void;
    whenDenied?: 'text' | 'hide';
  } & (AppPathParams<U> extends never
    ? { params?: undefined }
    : { params: AppPathParams<U> });

  let {
    path,
    href: readyHref,
    keepScroll = false,
    params,
    children,
    text,
    class: className,
    variant,
    kind,
    icon,
    testid,
    title,
    search,
    hash,
    onclick,
    whenDenied = 'text',
  }: Props = $props();

  const hasTarget = $derived(path != null || (readyHref != null && readyHref !== ''));

  // WHY: never composite `.link` onto a caller's class: `.link:visited` and `.link:hover` would win
  // over the caller's own look. A call site that needs both spells `class="link foo"`.
  const anchorClass = $derived(
    className ?? (icon ? 'link link--icon' : variant === 'open' ? 'link link--open' : variant === 'related' ? 'link link--related' : 'link'),
  );
  const relatedKind = $derived(variant === 'related' && kind ? detailKindInfo(kind) : null);

  // CONTRACT(SvRouter): an empty search is no search: sv-router serializes it to undefined and
  // p() would append that text to the path.
  const hasSearch = $derived(
    typeof search === 'string' ? search !== '' : !!search && Object.keys(search).length > 0,
  );
  const href = $derived.by(() => {
    if (!hasTarget) return '';
    if (path == null) return readyHref ?? '';
    const place = hash ? `#${hash}` : '';
    return rmaUi().router.href(path, {
      params: params as Record<string, string> | undefined,
      search: hasSearch ? search : undefined,
    }) + place;
  });

  const denied = $derived(hasTarget && !rmaUi().router.canOpen(href));
  const isNavigable = $derived(hasTarget && !denied);
  const isShown = $derived(!(denied && whenDenied === 'hide'));
</script>

{#snippet content()}
  {#if relatedKind}
    <Icon name={relatedKind.icon} size={13} />
    <span>{text ?? relatedKind.label}</span>
    <span class="link--related__arrow">→</span>
  {:else if icon}
    <Icon name={icon} size={14} />
    {#if children}{@render children()}{:else}<span>{text ?? ''}</span>{/if}
  {:else if children}{@render children()}{:else}{text ?? ''}{/if}
{/snippet}

{#snippet anchor()}
  <a {href} class={anchorClass} {title} data-testid={testid} {onclick} data-scroll-to-top={keepScroll ? 'false' : undefined}>
    {@render content()}
  </a>
{/snippet}

{#if isShown && isNavigable}
  {@render anchor()}
{:else if isShown}
  <span class={className} data-testid={testid}>{@render content()}</span>
{/if}
