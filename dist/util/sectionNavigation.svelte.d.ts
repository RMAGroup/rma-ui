export declare const SUBMIT_PANEL_ANCHOR = "needed-to-submit";
export type SectionStatus = 'complete' | 'partial' | 'required-empty' | 'optional';
export interface SectionViewModel {
    id: string;
    label: string;
    anchorId: string;
    status: SectionStatus;
}
export type SectionMark = 'done' | 'open' | 'none';
export declare function sectionMarkOf(status: SectionStatus): SectionMark;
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
/**
 * WHY: at the very bottom the last sections can all be on screen at once, so the highlight goes to the
 * last one on screen, not merely the last section.
 */
export declare function pickActiveSection(sections: readonly SectionBox[], view: SpyView): string;
export declare function isEditableTarget(target: {
    tagName?: string;
    isContentEditable?: boolean;
    getAttribute?: (name: string) => string | null;
} | null | undefined): boolean;
/** WHY: Tab moves the focus and the browser scrolls it into view, so it counts as scrolling even in a field. */
export declare function keyReleasesPin(key: string, target: Parameters<typeof isEditableTarget>[0]): boolean;
/** WHY: a press on the scroller itself, not on something inside it, is its scrollbar being dragged. */
export declare function pointerReleasesPin(target: unknown, scroller: unknown): boolean;
export declare function panelFocusTarget(panel: Element): HTMLElement | null;
export interface SpyScroller {
    view(): SpyView;
    boxOf(el: Element): {
        top: number;
        bottom: number;
    };
    listen(onScroll: () => void, onUserScroll: () => void): () => void;
    visibleHeight(): number;
    scrollMarginTop(el: Element): number;
}
/** WHY: `anyElement` gives a section registered at call time; a re-render can replace a remembered one. */
export type SpyEnv = (anyElement: () => Element | null) => SpyScroller | null;
/** WHY: a wheel over a list or a slideout scrolls that, not the page, so it must not release the pin. */
export declare function wheelReleasesPin(scrollerUnderPointer: unknown, pageScroller: unknown): boolean;
/** WHY: the scroll is decided from layout before anything moves, so a click makes exactly one scroll. */
export declare function jumpPlan(section: {
    top: number;
}, field: {
    top: number;
    height: number;
}, visibleHeight: number | undefined, scrollMargin?: number): 'section' | 'field';
export declare class SectionNavigation {
    activeId: string;
    private elements;
    private panelIds;
    /** WHY: the sticky right-column panel is always on screen, so it is a jump target the highlight never follows. */
    private targets;
    private env;
    private scroller;
    private stopListening;
    /** WHY: a clicked section stays highlighted until the person scrolls, so the highlight does not fight the jump. */
    private pinned;
    constructor(env?: SpyEnv);
    elementOf: (anchorId: string) => Element | null;
    registerPanel: (anchorId: string, el: Element | null, previous?: Element) => void;
    registerPanelTarget: (anchorId: string, el: Element | null, previous?: Element) => void;
    /** MUST-MATCH(registerFormSection.ts): the action passes the element on mount and null on destroy. */
    register: (anchorId: string, el: Element | null, previous?: Element) => void;
    private attach;
    private detach;
    refresh: () => void;
    scrollTo: (anchorId: string) => boolean;
    /** WHY: a record page has no field to focus; the section stays highlighted until the person scrolls. */
    showSection: (anchorId: string) => boolean;
    jumpTo: (anchorId: string) => void;
    private jumpToPanel;
}
