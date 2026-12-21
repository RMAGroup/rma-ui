import { findFirstGap } from '$lib/util/focusFirstGap';
import { scrollBehavior } from '$lib/util/motion';

export const SUBMIT_PANEL_ANCHOR = 'needed-to-submit';

export type SectionStatus = 'complete' | 'partial' | 'required-empty' | 'optional';

export interface SectionViewModel {
  id: string;
  label: string;
  anchorId: string;
  status: SectionStatus;
}

export type SectionMark = 'done' | 'open' | 'none';

export function sectionMarkOf(status: SectionStatus): SectionMark {
  switch (status) {
    case 'complete':
      return 'done';
    case 'partial':
    case 'required-empty':
      return 'open';
    case 'optional':
      return 'none';
  }
}

/** WHY: any common origin works; only the differences between boxes matter. */
export interface SectionBox {
  anchorId: string;
  top: number;
  bottom: number;
}

export interface SpyView {
  top: number;
  bottom: number;
  atTop: boolean;
  atBottom: boolean;
}

/** WHY: a section counts as "the one we are in" once its top passes this share of the view, from the top. */
const ACTIVE_BAND = 0.45;

/**
 * WHY: at the very bottom the last sections can all be on screen at once, so the highlight goes to the
 * last one on screen, not merely the last section.
 */
export function pickActiveSection(sections: readonly SectionBox[], view: SpyView): string {
  if (sections.length === 0) return '';
  if (view.atTop) return sections[0].anchorId;
  const onScreen = sections.filter((s) => s.bottom > view.top && s.top < view.bottom);
  if (view.atBottom) return (onScreen.at(-1) ?? sections.at(-1)!).anchorId;
  const line = view.top + (view.bottom - view.top) * ACTIVE_BAND;
  const passed = sections.filter((s) => s.top <= line && s.bottom > view.top);
  return (passed.at(-1) ?? onScreen[0] ?? sections[0]).anchorId;
}

const SCROLL_KEYS: ReadonlySet<string> = new Set(['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' ', 'Spacebar']);

export function isEditableTarget(target: { tagName?: string; isContentEditable?: boolean; getAttribute?: (name: string) => string | null } | null | undefined): boolean {
  if (!target) return false;
  const tag = (target.tagName ?? '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable) return true;
  const role = target.getAttribute?.('role');
  return role === 'combobox' || role === 'listbox' || role === 'textbox';
}

/** WHY: Tab moves the focus and the browser scrolls it into view, so it counts as scrolling even in a field. */
export function keyReleasesPin(key: string, target: Parameters<typeof isEditableTarget>[0]): boolean {
  if (key === 'Tab') return true;
  return SCROLL_KEYS.has(key) && !isEditableTarget(target);
}

/** WHY: a press on the scroller itself, not on something inside it, is its scrollbar being dragged. */
export function pointerReleasesPin(target: unknown, scroller: unknown): boolean {
  return target !== null && target !== undefined && target === scroller;
}

export function panelFocusTarget(panel: Element): HTMLElement | null {
  return (
    panel.querySelector<HTMLElement>('button.primary:not([disabled])') ??
    panel.querySelector<HTMLElement>('.checklist__line button:not([disabled])')
  );
}

export interface SpyScroller {
  view(): SpyView;
  boxOf(el: Element): { top: number; bottom: number };
  listen(onScroll: () => void, onUserScroll: () => void): () => void;
  visibleHeight(): number;
  scrollMarginTop(el: Element): number;
}
/** WHY: `anyElement` gives a section registered at call time; a re-render can replace a remembered one. */
export type SpyEnv = (anyElement: () => Element | null) => SpyScroller | null;

function nearestScroller(el: Element | null): HTMLElement | null {
  for (let node: Element | null = el; node; node = node.parentElement) {
    const overflowY = getComputedStyle(node).overflowY;
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node as HTMLElement;
  }
  return (document.scrollingElement as HTMLElement | null) ?? null;
}

/** WHY: a wheel over a list or a slideout scrolls that, not the page, so it must not release the pin. */
export function wheelReleasesPin(scrollerUnderPointer: unknown, pageScroller: unknown): boolean {
  return scrollerUnderPointer !== null && scrollerUnderPointer !== undefined && scrollerUnderPointer === pageScroller;
}

/** CONTRACT(Browser): scroll events do not bubble; a capture-phase listener on document hears every element's scroll. */
const browserEnv: SpyEnv = (anyElement) => {
  if (typeof document === 'undefined') return null;
  const pageScroller = (): HTMLElement | null => {
    const el = anyElement();
    return el ? nearestScroller(el.parentElement) : ((document.scrollingElement as HTMLElement | null) ?? null);
  };
  const view = (): SpyView => {
    const scroller = pageScroller();
    if (!scroller) return { top: 0, bottom: window.innerHeight, atTop: true, atBottom: false };
    const isPage = scroller === document.scrollingElement;
    const r = isPage ? { top: 0, bottom: window.innerHeight } : scroller.getBoundingClientRect();
    return {
      top: r.top,
      bottom: r.bottom,
      atTop: scroller.scrollTop <= 1,
      atBottom: scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1,
    };
  };
  return {
    view,
    // CONTRACT(Browser): a DOMRect's top and bottom are prototype getters, so spreading one copies nothing.
    boxOf: (e) => {
      const r = e.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom };
    },
    listen: (onScroll, onUserScroll) => {
      const opts = { capture: true, passive: true } as const;
      const onMove = (e: Event) => {
        if (wheelReleasesPin(nearestScroller(e.target as Element | null), pageScroller())) onUserScroll();
      };
      const onKey = (e: KeyboardEvent) => {
        if (keyReleasesPin(e.key, e.target as Element | null)) onUserScroll();
      };
      const onPointer = (e: PointerEvent) => {
        if (pointerReleasesPin(e.target, pageScroller())) onUserScroll();
      };
      document.addEventListener('scroll', onScroll, opts);
      document.addEventListener('wheel', onMove, opts);
      document.addEventListener('touchmove', onMove, opts);
      document.addEventListener('keydown', onKey, opts);
      document.addEventListener('pointerdown', onPointer, opts);
      return () => {
        document.removeEventListener('scroll', onScroll, opts);
        document.removeEventListener('wheel', onMove, opts);
        document.removeEventListener('touchmove', onMove, opts);
        document.removeEventListener('keydown', onKey, opts);
        document.removeEventListener('pointerdown', onPointer, opts);
      };
    },
    visibleHeight: () => {
      const scroller = pageScroller();
      return scroller && scroller !== document.scrollingElement ? scroller.clientHeight : window.innerHeight;
    },
    scrollMarginTop: (e) => Number.parseFloat(getComputedStyle(e).scrollMarginTop) || 0,
  };
};

/** WHY: the scroll is decided from layout before anything moves, so a click makes exactly one scroll. */
export function jumpPlan(
  section: { top: number },
  field: { top: number; height: number },
  visibleHeight: number | undefined,
  scrollMargin = 0,
): 'section' | 'field' {
  if (visibleHeight === undefined) return 'section';
  const fieldBottomInSection = field.top - section.top + field.height;
  // WHY: the section stops `scrollMargin` below the top of the view (the phone's sticky strip).
  return fieldBottomInSection <= visibleHeight - scrollMargin ? 'section' : 'field';
}

export class SectionNavigation {
  activeId = $state('');

  private elements = new Map<string, Element>();
  private panelIds = new Set<string>();
  /** WHY: the sticky right-column panel is always on screen, so it is a jump target the highlight never follows. */
  private targets = new Map<string, Element>();
  private env: SpyEnv;
  private scroller: SpyScroller | null = null;
  private stopListening: (() => void) | null = null;
  /** WHY: a clicked section stays highlighted until the person scrolls, so the highlight does not fight the jump. */
  private pinned: string | null = null;

  constructor(env: SpyEnv = browserEnv) {
    this.env = env;
  }

  elementOf = (anchorId: string): Element | null => this.elements.get(anchorId) ?? null;

  registerPanel = (anchorId: string, el: Element | null, previous?: Element) => {
    if (el) this.panelIds.add(anchorId);
    this.register(anchorId, el, previous);
  };

  registerPanelTarget = (anchorId: string, el: Element | null, previous?: Element) => {
    if (!el) {
      if (previous && this.targets.get(anchorId) !== previous) return;
      this.targets.delete(anchorId);
      return;
    }
    this.panelIds.add(anchorId);
    this.targets.set(anchorId, el);
  };

  /** MUST-MATCH(registerFormSection.ts): the action passes the element on mount and null on destroy. */
  register = (anchorId: string, el: Element | null, previous?: Element) => {
    if (!el) {
      // WHY: a replacement under the same anchor registers before the old section is destroyed; keep it.
      if (previous && this.elements.get(anchorId) !== previous) return;
      this.elements.delete(anchorId);
      if (this.elements.size === 0) this.detach();
      else this.refresh();
      return;
    }
    this.elements.set(anchorId, el);
    if (!this.scroller) this.attach();
    this.refresh();
  };

  private attach() {
    const scroller = this.env(() => this.elements.values().next().value ?? null);
    if (!scroller) return;
    this.scroller = scroller;
    this.stopListening = scroller.listen(this.refresh, () => {
      this.pinned = null;
      this.refresh();
    });
  }

  private detach() {
    this.stopListening?.();
    this.stopListening = null;
    this.scroller = null;
    this.pinned = null;
  }

  refresh = () => {
    const scroller = this.scroller;
    if (!scroller) return;
    // WHY: a pinned panel that is only a jump target is not in `elements`, but its pin still holds.
    if (this.pinned !== null && (this.elements.has(this.pinned) || this.targets.has(this.pinned))) {
      this.activeId = this.pinned;
      return;
    }
    const boxes: SectionBox[] = [...this.elements].map(([anchorId, el]) => {
      const box = scroller.boxOf(el);
      return { anchorId, top: box.top, bottom: box.bottom };
    });
    boxes.sort((a, b) => a.top - b.top);
    this.activeId = pickActiveSection(boxes, scroller.view());
  };

  scrollTo = (anchorId: string): boolean => {
    const el = this.elements.get(anchorId);
    if (!el) return false;
    el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    return true;
  };

  /** WHY: a record page has no field to focus; the section stays highlighted until the person scrolls. */
  showSection = (anchorId: string): boolean => {
    if (!this.elements.has(anchorId)) return false;
    this.pinned = anchorId;
    this.activeId = anchorId;
    return this.scrollTo(anchorId);
  };

  jumpTo = (anchorId: string) => {
    if (this.panelIds.has(anchorId)) return this.jumpToPanel(anchorId);
    const el = this.elements.get(anchorId);
    if (!el) return;
    const target = findFirstGap(el);
    const height = this.scroller?.visibleHeight() ?? (typeof window === 'undefined' ? undefined : window.innerHeight);
    const plan = target ? jumpPlan(el.getBoundingClientRect(), target.getBoundingClientRect(), height, this.scroller?.scrollMarginTop(el) ?? 0) : 'section';
    this.pinned = anchorId;
    this.activeId = anchorId;
    if (target && plan === 'field') target.scrollIntoView({ block: 'center', behavior: scrollBehavior() });
    else this.scrollTo(anchorId);
    target?.focus({ preventScroll: true });
  };

  private jumpToPanel(anchorId: string) {
    const inForm = this.elements.get(anchorId);
    const el = inForm ?? this.targets.get(anchorId);
    if (!el) return;
    this.pinned = anchorId;
    this.activeId = anchorId;
    if (inForm) this.scrollTo(anchorId);
    else el.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
    const target = panelFocusTarget(el);
    target?.focus({ preventScroll: true });
  }
}
