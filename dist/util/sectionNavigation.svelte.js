import { findFirstGap } from './focusFirstGap';
import { scrollBehavior } from './motion';
export const SUBMIT_PANEL_ANCHOR = 'needed-to-submit';
export function sectionMarkOf(status) {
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
/** WHY: a section counts as "the one we are in" once its top passes this share of the view, from the top. */
const ACTIVE_BAND = 0.45;
/**
 * WHY: at the very bottom the last sections can all be on screen at once, so the highlight goes to the
 * last one on screen, not merely the last section.
 */
export function pickActiveSection(sections, view) {
    if (sections.length === 0)
        return '';
    if (view.atTop)
        return sections[0].anchorId;
    const onScreen = sections.filter((s) => s.bottom > view.top && s.top < view.bottom);
    if (view.atBottom)
        return (onScreen.at(-1) ?? sections.at(-1)).anchorId;
    const line = view.top + (view.bottom - view.top) * ACTIVE_BAND;
    const passed = sections.filter((s) => s.top <= line && s.bottom > view.top);
    return (passed.at(-1) ?? onScreen[0] ?? sections[0]).anchorId;
}
const SCROLL_KEYS = new Set(['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' ', 'Spacebar']);
export function isEditableTarget(target) {
    if (!target)
        return false;
    const tag = (target.tagName ?? '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable)
        return true;
    const role = target.getAttribute?.('role');
    return role === 'combobox' || role === 'listbox' || role === 'textbox';
}
/** WHY: Tab moves the focus and the browser scrolls it into view, so it counts as scrolling even in a field. */
export function keyReleasesPin(key, target) {
    if (key === 'Tab')
        return true;
    return SCROLL_KEYS.has(key) && !isEditableTarget(target);
}
/** WHY: a press on the scroller itself, not on something inside it, is its scrollbar being dragged. */
export function pointerReleasesPin(target, scroller) {
    return target !== null && target !== undefined && target === scroller;
}
export function panelFocusTarget(panel) {
    return (panel.querySelector('button.primary:not([disabled])') ??
        panel.querySelector('.checklist__line button:not([disabled])'));
}
function nearestScroller(el) {
    for (let node = el; node; node = node.parentElement) {
        const overflowY = getComputedStyle(node).overflowY;
        if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight)
            return node;
    }
    return document.scrollingElement ?? null;
}
/** WHY: a wheel over a list or a slideout scrolls that, not the page, so it must not release the pin. */
export function wheelReleasesPin(scrollerUnderPointer, pageScroller) {
    return scrollerUnderPointer !== null && scrollerUnderPointer !== undefined && scrollerUnderPointer === pageScroller;
}
/** CONTRACT(Browser): scroll events do not bubble; a capture-phase listener on document hears every element's scroll. */
const browserEnv = (anyElement) => {
    if (typeof document === 'undefined')
        return null;
    const pageScroller = () => {
        const el = anyElement();
        return el ? nearestScroller(el.parentElement) : (document.scrollingElement ?? null);
    };
    const view = () => {
        const scroller = pageScroller();
        if (!scroller)
            return { top: 0, bottom: window.innerHeight, atTop: true, atBottom: false };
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
            const opts = { capture: true, passive: true };
            const onMove = (e) => {
                if (wheelReleasesPin(nearestScroller(e.target), pageScroller()))
                    onUserScroll();
            };
            const onKey = (e) => {
                if (keyReleasesPin(e.key, e.target))
                    onUserScroll();
            };
            const onPointer = (e) => {
                if (pointerReleasesPin(e.target, pageScroller()))
                    onUserScroll();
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
export function jumpPlan(section, field, visibleHeight, scrollMargin = 0) {
    if (visibleHeight === undefined)
        return 'section';
    const fieldBottomInSection = field.top - section.top + field.height;
    // WHY: the section stops `scrollMargin` below the top of the view (the phone's sticky strip).
    return fieldBottomInSection <= visibleHeight - scrollMargin ? 'section' : 'field';
}
export class SectionNavigation {
    activeId = $state('');
    elements = new Map();
    panelIds = new Set();
    /** WHY: the sticky right-column panel is always on screen, so it is a jump target the highlight never follows. */
    targets = new Map();
    env;
    scroller = null;
    stopListening = null;
    /** WHY: a clicked section stays highlighted until the person scrolls, so the highlight does not fight the jump. */
    pinned = null;
    constructor(env = browserEnv) {
        this.env = env;
    }
    elementOf = (anchorId) => this.elements.get(anchorId) ?? null;
    registerPanel = (anchorId, el, previous) => {
        if (el)
            this.panelIds.add(anchorId);
        this.register(anchorId, el, previous);
    };
    registerPanelTarget = (anchorId, el, previous) => {
        if (!el) {
            if (previous && this.targets.get(anchorId) !== previous)
                return;
            this.targets.delete(anchorId);
            return;
        }
        this.panelIds.add(anchorId);
        this.targets.set(anchorId, el);
    };
    /** MUST-MATCH(registerFormSection.ts): the action passes the element on mount and null on destroy. */
    register = (anchorId, el, previous) => {
        if (!el) {
            // WHY: a replacement under the same anchor registers before the old section is destroyed; keep it.
            if (previous && this.elements.get(anchorId) !== previous)
                return;
            this.elements.delete(anchorId);
            if (this.elements.size === 0)
                this.detach();
            else
                this.refresh();
            return;
        }
        this.elements.set(anchorId, el);
        if (!this.scroller)
            this.attach();
        this.refresh();
    };
    attach() {
        const scroller = this.env(() => this.elements.values().next().value ?? null);
        if (!scroller)
            return;
        this.scroller = scroller;
        this.stopListening = scroller.listen(this.refresh, () => {
            this.pinned = null;
            this.refresh();
        });
    }
    detach() {
        this.stopListening?.();
        this.stopListening = null;
        this.scroller = null;
        this.pinned = null;
    }
    refresh = () => {
        const scroller = this.scroller;
        if (!scroller)
            return;
        // WHY: a pinned panel that is only a jump target is not in `elements`, but its pin still holds.
        if (this.pinned !== null && (this.elements.has(this.pinned) || this.targets.has(this.pinned))) {
            this.activeId = this.pinned;
            return;
        }
        const boxes = [...this.elements].map(([anchorId, el]) => {
            const box = scroller.boxOf(el);
            return { anchorId, top: box.top, bottom: box.bottom };
        });
        boxes.sort((a, b) => a.top - b.top);
        this.activeId = pickActiveSection(boxes, scroller.view());
    };
    scrollTo = (anchorId) => {
        const el = this.elements.get(anchorId);
        if (!el)
            return false;
        el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
        return true;
    };
    /** WHY: a record page has no field to focus; the section stays highlighted until the person scrolls. */
    showSection = (anchorId) => {
        if (!this.elements.has(anchorId))
            return false;
        this.pinned = anchorId;
        this.activeId = anchorId;
        return this.scrollTo(anchorId);
    };
    jumpTo = (anchorId) => {
        if (this.panelIds.has(anchorId))
            return this.jumpToPanel(anchorId);
        const el = this.elements.get(anchorId);
        if (!el)
            return;
        const target = findFirstGap(el);
        const height = this.scroller?.visibleHeight() ?? (typeof window === 'undefined' ? undefined : window.innerHeight);
        const plan = target ? jumpPlan(el.getBoundingClientRect(), target.getBoundingClientRect(), height, this.scroller?.scrollMarginTop(el) ?? 0) : 'section';
        this.pinned = anchorId;
        this.activeId = anchorId;
        if (target && plan === 'field')
            target.scrollIntoView({ block: 'center', behavior: scrollBehavior() });
        else
            this.scrollTo(anchorId);
        target?.focus({ preventScroll: true });
    };
    jumpToPanel(anchorId) {
        const inForm = this.elements.get(anchorId);
        const el = inForm ?? this.targets.get(anchorId);
        if (!el)
            return;
        this.pinned = anchorId;
        this.activeId = anchorId;
        if (inForm)
            this.scrollTo(anchorId);
        else
            el.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
        const target = panelFocusTarget(el);
        target?.focus({ preventScroll: true });
    }
}
