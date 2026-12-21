/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import {
  SectionNavigation,
  isEditableTarget,
  jumpPlan,
  keyReleasesPin,
  panelFocusTarget,
  pointerReleasesPin,
  SUBMIT_PANEL_ANCHOR,
  wheelReleasesPin,
  pickActiveSection,
  sectionMarkOf,
  type SectionBox,
  type SpyEnv,
  type SpyScroller,
  type SpyView,
} from './sectionNavigation.svelte';

function sectionEl(name: string, log: string[], opts: { top?: number; marked?: { top: number }[] } = {}) {
  const control = (c: { top: number }) =>
    ({
      matches: () => false,
      getBoundingClientRect: () => ({ width: 100, height: 30, top: c.top }),
      focus: (o: unknown) => log.push(`focus ${JSON.stringify(o)}`),
      scrollIntoView: (o: unknown) => log.push(`field ${JSON.stringify(o)}`),
    }) as unknown as HTMLElement;
  return {
    getBoundingClientRect: () => ({ top: opts.top ?? 0 }),
    scrollIntoView: (o: unknown) => log.push(`section ${name} ${JSON.stringify(o)}`),
    querySelectorAll: (sel: string) => (sel.includes('.field--required') ? (opts.marked ?? []).map(control) : []),
  } as unknown as Element;
}

function fakeScroller(height = 600) {
  const state = {
    view: { top: 0, bottom: height, atTop: true, atBottom: false } as SpyView,
    boxes: new Map<Element, { top: number; bottom: number }>(),
    onScroll: () => {},
    onUserScroll: () => {},
    listening: false,
    margin: 0,
  };
  const scroller: SpyScroller = {
    view: () => state.view,
    boxOf: (el) => state.boxes.get(el) ?? { top: 0, bottom: 0 },
    listen: (onScroll, onUserScroll) => {
      state.onScroll = onScroll;
      state.onUserScroll = onUserScroll;
      state.listening = true;
      return () => (state.listening = false);
    },
    visibleHeight: () => height,
    scrollMarginTop: () => state.margin,
  };
  const env: SpyEnv = () => scroller;
  return { state, env };
}

describe('pickActiveSection', () => {
  const box = (anchorId: string, top: number, bottom: number): SectionBox => ({ anchorId, top, bottom });
  const form = [box('a', 0, 300), box('b', 300, 700), box('c', 700, 1000), box('d', 1000, 1100)];
  const view = (top: number, over: Partial<SpyView> = {}): SpyView => ({ top, bottom: top + 600, atTop: false, atBottom: false, ...over });

  test('pickActiveSection_WhenScrollerIsAtTheTop_ShouldPickTheFirstSection', () => {
    expect(pickActiveSection(form, view(0, { atTop: true }))).toBe('a');
    expect(pickActiveSection([box('a', 0, 200), box('b', 200, 400)], view(0, { atTop: true, atBottom: true }))).toBe('a');
  });

  test('pickActiveSection_WhenScrolledInBetween_ShouldPickTheLastSectionPastTheUpperPartOfTheView', () => {
    expect(pickActiveSection(form, view(100))).toBe('b');
    expect(pickActiveSection(form, view(500))).toBe('c');
    expect(pickActiveSection(form, view(10))).toBe('a');
  });

  test('pickActiveSection_WhenScrollerIsAtTheBottom_ShouldPickTheLastSectionOnScreen', () => {
    expect(pickActiveSection(form, view(500, { atBottom: true }))).toBe('d');
    expect(pickActiveSection(form, view(600, { atBottom: true }))).toBe('d');
    expect(pickActiveSection([box('a', 0, 300), box('b', 300, 900), box('c', 900, 1500)], { top: 300, bottom: 880, atTop: false, atBottom: true })).toBe('b');
  });

  test('pickActiveSection_WithNoSections_ShouldReturnEmpty', () => {
    expect(pickActiveSection([], view(0, { atTop: true }))).toBe('');
  });
});

describe('SectionNavigation', () => {
  const setup = () => {
    const { state, env } = fakeScroller();
    const nav = new SectionNavigation(env);
    const log: string[] = [];
    const els = ['a', 'b', 'c'].map((n) => sectionEl(n, log));
    [[0, 300], [300, 700], [700, 1000]].forEach(([top, bottom], i) => state.boxes.set(els[i], { top, bottom }));
    els.forEach((el, i) => nav.register(['a', 'b', 'c'][i], el));
    return { state, nav, log, els };
  };

  test('SectionNavigation_WhenScrolledFromTheTop_ShouldHighlightTheFirstSectionThenFollow', () => {
    const { state, nav } = setup();
    expect(nav.activeId).toBe('a');
    state.view = { top: 350, bottom: 950, atTop: false, atBottom: false };
    state.onScroll();
    expect(nav.activeId).toBe('b');
  });

  test('SectionNavigation_WhenSectionIsClicked_ShouldKeepItHighlightedUntilThePersonScrolls', () => {
    const { state, nav } = setup();
    nav.jumpTo('c');
    expect(nav.activeId).toBe('c');
    // WHY: the jump's own scroll ends at the bottom, where "the last on screen" would be b or c.
    state.view = { top: 400, bottom: 1000, atTop: false, atBottom: true };
    state.onScroll();
    expect(nav.activeId).toBe('c');
    state.view = { top: 0, bottom: 600, atTop: true, atBottom: false };
    state.onUserScroll();
    expect(nav.activeId).toBe('a');
  });

  test('SectionNavigation_WhenShowingASectionOnAShortPage_ShouldKeepItHighlightedUntilThePersonScrolls', () => {
    const { state, nav, log } = setup();
    expect(nav.showSection('b')).toBe(true);
    state.view = { top: 400, bottom: 1000, atTop: false, atBottom: true };
    state.onScroll();
    expect([nav.activeId, log.at(-1)?.startsWith('section b')]).toEqual(['b', true]);
    state.onUserScroll();
    expect(nav.activeId).toBe('c');
    expect(nav.showSection('nope')).toBe(false);
  });

  test('SectionNavigation_WhenLastSectionIsForgotten_ShouldStopListening', () => {
    const { state, nav, els } = setup();
    ['a', 'b', 'c'].forEach((n) => nav.register(n, null));
    expect(state.listening).toBe(false);
    expect(els.length).toBe(3);
  });

  test('SectionNavigation_WithoutScroller_ShouldHaveNoHighlightAndNotThrow', () => {
    const nav = new SectionNavigation(() => null);
    nav.register('a', sectionEl('a', []));
    expect(nav.activeId).toBe('');
  });
});

describe('SectionNavigation', () => {
  test('SectionNavigation_WhenRegisteringNullOrANewElement_ShouldForgetOrReplaceTheSection', () => {
    const nav = new SectionNavigation(() => null);
    const first = sectionEl('1', []);
    const second = sectionEl('2', []);
    nav.register('sec', first);
    nav.register('sec', second);
    expect(nav.elementOf('sec')).toBe(second);
    nav.register('sec', null);
    expect(nav.elementOf('sec')).toBeNull();
  });

  test('SectionNavigation_WhenScrollingToKnownOrUnknownSection_ShouldScrollItToTheTopOrDoNothing', () => {
    const nav = new SectionNavigation(() => null);
    const log: string[] = [];
    nav.register('sec', sectionEl('sec', log));
    expect(nav.scrollTo('sec')).toBe(true);
    expect(log).toEqual(['section sec {"behavior":"smooth","block":"start"}']);
    expect(nav.scrollTo('nope')).toBe(false);
    expect(() => nav.jumpTo('nope')).not.toThrow();
  });
});

test('jumpPlan_WithFirstFieldThatFitsOrNot_ShouldScrollTheSectionOrTheField', () => {
  expect(jumpPlan({ top: 400 }, { top: 440, height: 30 }, 600)).toBe('section');
  expect(jumpPlan({ top: 0 }, { top: 570, height: 30 }, 600)).toBe('section');
  expect(jumpPlan({ top: 0 }, { top: 580, height: 30 }, 600)).toBe('field');
  expect(jumpPlan({ top: 900 }, { top: 2000, height: 30 }, 600)).toBe('field');
  expect(jumpPlan({ top: 900 }, { top: 2000, height: 30 }, undefined)).toBe('section');
});

test('jumpPlan_WithScrollMargin_ShouldTakeItFromTheAvailableView', () => {
  expect(jumpPlan({ top: 0 }, { top: 540, height: 30 }, 600)).toBe('section');
  expect(jumpPlan({ top: 0 }, { top: 540, height: 30 }, 600, 60)).toBe('field');
  expect(jumpPlan({ top: 0 }, { top: 500, height: 30 }, 600, 60)).toBe('section');
});

const rig = (sectionTop: number, fieldTop: number, height: number) => {
  const { env } = fakeScroller(height);
  const log: string[] = [];
  const nav = new SectionNavigation(env);
  nav.register('s', sectionEl('s', log, { top: sectionTop, marked: [{ top: fieldTop }] }));
  nav.jumpTo('s');
  return log;
};

test('SectionNavigation_WhenJumpingToSectionWhoseFieldFits_ShouldScrollOnlyTheSectionAndFocusWithoutScrolling', () => {
  expect(rig(1200, 1250, 600)).toEqual(['section s {"behavior":"smooth","block":"start"}', 'focus {"preventScroll":true}']);
});

test('SectionNavigation_WhenJumpingToSectionWhoseFieldDoesNotFit_ShouldCenterTheFieldAndLeaveTheSection', () => {
  expect(rig(1200, 2000, 600)).toEqual(['field {"block":"center","behavior":"smooth"}', 'focus {"preventScroll":true}']);
});

describe('sectionMarkOf', () => {
  test('sectionMarkOf_WithEachCompletion_ShouldReturnDoneOpenOrNone', () => {
    expect(sectionMarkOf('complete')).toBe('done');
    expect(sectionMarkOf('partial')).toBe('open');
    expect(sectionMarkOf('required-empty')).toBe('open');
    expect(sectionMarkOf('optional')).toBe('none');
  });
});

const el = (tagName: string, attrs: Record<string, string> = {}, isContentEditable = false) => ({
  tagName,
  isContentEditable,
  getAttribute: (n: string) => attrs[n] ?? null,
});

test('keyReleasesPin_WithScrollingKeyOutsideAFieldOrTab_ShouldReturnTrue', () => {
  for (const key of ['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' ']) {
    expect(keyReleasesPin(key, el('DIV'))).toBe(true);
  }
  expect(keyReleasesPin('Tab', el('INPUT'))).toBe(true);
});

test('keyReleasesPin_WithTypingInAFieldOrArrowingInAPicker_ShouldReturnFalse', () => {
  expect(keyReleasesPin('a', el('INPUT'))).toBe(false);
  expect(keyReleasesPin('Backspace', el('TEXTAREA'))).toBe(false);
  expect(keyReleasesPin('ArrowDown', el('SELECT'))).toBe(false);
  expect(keyReleasesPin('ArrowDown', el('INPUT', { role: 'combobox' }))).toBe(false);
  expect(keyReleasesPin('ArrowUp', el('DIV', { role: 'listbox' }))).toBe(false);
  expect(keyReleasesPin(' ', el('DIV', {}, true))).toBe(false);
  expect(keyReleasesPin('a', el('DIV'))).toBe(false);
  expect(isEditableTarget(null)).toBe(false);
});

test('pointerReleasesPin_WithPressOnTheScrollerOrInsideIt_ShouldReturnTrueOnlyForTheScroller', () => {
  const scroller = {};
  expect(pointerReleasesPin(scroller, scroller)).toBe(true);
  expect(pointerReleasesPin({}, scroller)).toBe(false);
  expect(pointerReleasesPin(null, scroller)).toBe(false);
});

describe('SectionNavigation', () => {
  test('SectionNavigation_WhenSectionsRegisterOneByOne_ShouldFollowEveryOneOnScroll', () => {
    const { state, env } = fakeScroller();
    const nav = new SectionNavigation(env);
    const log: string[] = [];
    const names = ['type', 'identity', 'addresses', 'contacts', 'payment', 'note', 'documents'];
    const els = names.map((n) => sectionEl(n, log));
    names.forEach((_, i) => state.boxes.set(els[i], { top: i * 400, bottom: i * 400 + 400 }));
    els.forEach((el, i) => nav.register(`vr-section-${names[i]}`, el));
    expect(nav.activeId).toBe('vr-section-type');
    state.view = { top: 1100, bottom: 1700, atTop: false, atBottom: false };
    state.onScroll();
    expect(nav.activeId).toBe('vr-section-contacts');
    state.view = { top: 2200, bottom: 2800, atTop: false, atBottom: true };
    state.onScroll();
    expect(nav.activeId).toBe('vr-section-documents');
  });

  test('SectionNavigation_WhenFirstRegistrationFindsNoScroller_ShouldStillAttachOnALaterOne', () => {
    const { state, env } = fakeScroller();
    let ready = false;
    const nav = new SectionNavigation((el) => (ready ? env(el) : null));
    const a = sectionEl('a', []);
    const b = sectionEl('b', []);
    state.boxes.set(a, { top: 0, bottom: 300 });
    state.boxes.set(b, { top: 300, bottom: 700 });
    nav.register('a', a);
    expect(nav.activeId).toBe('');
    ready = true;
    nav.register('b', b);
    expect(nav.activeId).toBe('a');
    state.view = { top: 350, bottom: 950, atTop: false, atBottom: false };
    state.onScroll();
    expect(nav.activeId).toBe('b');
  });
});

// WHY: measured in the browser: .view-scroll top 90, clientHeight 1006, scrollHeight 2624; anchor tops at scrollTop 750.
const measured: SectionBox[] = [
  { anchorId: 'vendor-type', top: -550, bottom: -501 },
  { anchorId: 'vendor-identity', top: -475, bottom: -81 },
  { anchorId: 'addresses', top: -55, bottom: 328 },
  { anchorId: 'contacts', top: 354, bottom: 675 },
  { anchorId: 'payment-instruction', top: 701, bottom: 1307 },
  { anchorId: 'note', top: 1332, bottom: 1458 },
  { anchorId: 'documents', top: 1485, bottom: 1781 },
];
const middle: SpyView = { top: 90, bottom: 1096, atTop: false, atBottom: false };

test('pickActiveSection_WithBoxesMeasuredInTheBrowser_ShouldPickTheLastSectionAboveThe45PercentLine', () => {
  expect(pickActiveSection(measured, middle)).toBe('contacts');
});

test('pickActiveSection_WithSectionHoldingTheLine_ShouldPickIt', () => {
  const pdcr: SectionBox[] = [
    { anchorId: 'request', top: -170, bottom: -80 },
    { anchorId: 'payment-details', top: -43, bottom: 582 },
    { anchorId: 'reason', top: 582, bottom: 760 },
    { anchorId: 'documents', top: 760, bottom: 1100 },
  ];
  expect(pickActiveSection(pdcr, { top: 90, bottom: 1105, atTop: false, atBottom: false })).toBe('payment-details');
});

test('SectionNavigation_WithBoxesMeasuredInTheBrowser_ShouldFollowTheScrollInTheMiddle', () => {
  const { state, env } = fakeScroller();
  const nav = new SectionNavigation(env);
  const els = measured.map((m) => sectionEl(m.anchorId, []));
  els.forEach((el, i) => {
    state.boxes.set(el, { top: measured[i].top, bottom: measured[i].bottom });
    nav.register(measured[i].anchorId, el);
  });
  state.view = middle;
  state.onScroll();
  expect(nav.activeId).toBe('contacts');
});

test('SectionNavigation_WhenFirstRegisteredSectionIsReplaced_ShouldLookUpTheScrollerFromASectionStillThere', () => {
  const connected = new Set<Element>();
  const state = { view: { top: 90, bottom: 1096, atTop: false, atBottom: false } as SpyView, onScroll: () => {}, onUser: () => {} };
  const boxes = new Map<Element, { top: number; bottom: number }>();
  const env: SpyEnv = (anyElement) => ({
    view: () => {
      const el = anyElement();
      return el && connected.has(el) ? state.view : { top: 0, bottom: 1006, atTop: true, atBottom: false };
    },
    boxOf: (e) => boxes.get(e) ?? { top: 0, bottom: 0 },
    listen: (onScroll, onUser) => {
      state.onScroll = onScroll;
      state.onUser = onUser;
      return () => {};
    },
    visibleHeight: () => 1006,
    scrollMarginTop: () => 0,
  });
  const nav = new SectionNavigation(env);
  const place = (anchorId: string, i: number) => {
    const el = sectionEl(anchorId, []);
    connected.add(el);
    boxes.set(el, { top: measured[i].top, bottom: measured[i].bottom });
    return el;
  };
  const first = place('vendor-type', 0);
  nav.register('vendor-type', first);
  measured.slice(1).forEach((m, i) => nav.register(m.anchorId, place(m.anchorId, i + 1)));
  connected.delete(first);
  nav.register('vendor-type', place('vendor-type', 0));
  state.onScroll();
  expect(nav.activeId).toBe('contacts');
});

describe('wheelReleasesPin', () => {
  test('wheelReleasesPin_WithPageScrollerOrScrollerInsideIt_ShouldReturnTrueOnlyForThePageScroller', () => {
    const page = {};
    expect(wheelReleasesPin(page, page)).toBe(true);
    expect(wheelReleasesPin({}, page)).toBe(false);
    expect(wheelReleasesPin(null, page)).toBe(false);
  });
});

describe('SectionNavigation', () => {
  test('SectionNavigation_WhenOldElementIsDestroyedAfterItsReplacement_ShouldKeepTheReplacement', () => {
    const nav = new SectionNavigation(() => null);
    const oldEl = sectionEl('old', []);
    const newEl = sectionEl('new', []);
    nav.register('sec', oldEl);
    nav.register('sec', newEl);
    nav.register('sec', null, oldEl);
    expect(nav.elementOf('sec')).toBe(newEl);
    nav.register('sec', null, newEl);
    expect(nav.elementOf('sec')).toBeNull();
  });

  test('SectionNavigation_WhenDestroyedWithoutTheElement_ShouldStillRemove', () => {
    const nav = new SectionNavigation(() => null);
    nav.register('sec', sectionEl('a', []));
    nav.register('sec', null);
    expect(nav.elementOf('sec')).toBeNull();
  });
});

// CONTRACT(Browser): a DOMRect keeps top and bottom as prototype getters, so `{ ...rect }` copies nothing;
// this stub does the same, where plain-object stubs hid that bug.
class RectLike {
  constructor(private readonly t: number, private readonly b: number) {}
  get top() {
    return this.t;
  }
  get bottom() {
    return this.b;
  }
}

describe('SectionNavigation', () => {
  test('SectionNavigation_WithBoxesFromGetters_ShouldReadTopAndBottomByName', () => {
    const view: SpyView = { top: 90, bottom: 1096, atTop: false, atBottom: false };
    const env: SpyEnv = () => ({
      view: () => view,
      boxOf: (el) => el as unknown as { top: number; bottom: number },
      listen: () => () => {},
      visibleHeight: () => 1006,
      scrollMarginTop: () => 0,
    });
    const nav = new SectionNavigation(env);
    const rects = [[-550, -501], [-475, -81], [-55, 328], [354, 675], [701, 1307]];
    const names = ['type', 'identity', 'addresses', 'contacts', 'payment'];
    // WHY: separate components register out of document order; only reading the positions sorts them.
    [4, 3, 2, 1, 0].forEach((i) => nav.register(names[i], new RectLike(rects[i][0], rects[i][1]) as unknown as Element));
    nav.refresh();
    expect(nav.activeId).toBe('contacts');
  });
});

const panelEl = (log: string[], opts: { submit?: boolean; link?: boolean; top?: number } = {}) => {
  const btn = (name: string) =>
    ({ focus: (o: unknown) => log.push(`focus ${name} ${JSON.stringify(o)}`) }) as unknown as HTMLElement;
  return {
    getBoundingClientRect: () => ({ top: opts.top ?? 0, bottom: (opts.top ?? 0) + 200 }),
    scrollIntoView: (o: unknown) => log.push(`scroll ${JSON.stringify(o)}`),
    querySelector: (sel: string) => {
      if (sel.startsWith('button.primary')) return opts.submit ? btn('submit') : null;
      if (sel.startsWith('.checklist__line')) return opts.link ? btn('link') : null;
      return null;
    },
  } as unknown as Element;
};

test('panelFocusTarget_WithEnabledSubmitOrOpenLineOrNeither_ShouldReturnSubmitThenLinkThenNull', () => {
  const log: string[] = [];
  expect(panelFocusTarget(panelEl(log, { submit: true, link: true }))).not.toBeNull();
  panelFocusTarget(panelEl(log, { submit: true, link: true }))?.focus({ preventScroll: true });
  expect(log).toEqual(['focus submit {"preventScroll":true}']);
  log.length = 0;
  panelFocusTarget(panelEl(log, { link: true }))?.focus({ preventScroll: true });
  expect(log).toEqual(['focus link {"preventScroll":true}']);
  expect(panelFocusTarget(panelEl(log, {}))).toBeNull();
});

test('SectionNavigation_WhenJumpingToSubmitPanelAtTheEnd_ShouldScrollItLikeASectionAndFocusSubmit', () => {
  const { env } = fakeScroller();
  const nav = new SectionNavigation(env);
  const log: string[] = [];
  nav.register('vr-section-a', sectionEl('a', log));
  nav.registerPanel(SUBMIT_PANEL_ANCHOR, panelEl(log, { submit: true, link: true }));
  nav.jumpTo(SUBMIT_PANEL_ANCHOR);
  expect(log).toContain('focus submit {"preventScroll":true}');
  expect(log.some((l) => l.startsWith('scroll'))).toBe(true);
  expect(nav.activeId).toBe(SUBMIT_PANEL_ANCHOR);
});

test('SectionNavigation_WhenJumpingToSubmitPanelWithSubmitDisabled_ShouldFocusTheFirstOpenLineLink', () => {
  const nav = new SectionNavigation(() => null);
  const log: string[] = [];
  nav.registerPanel(SUBMIT_PANEL_ANCHOR, panelEl(log, { link: true }));
  nav.jumpTo(SUBMIT_PANEL_ANCHOR);
  expect(log.filter((l) => l.startsWith('focus'))).toEqual(['focus link {"preventScroll":true}']);
});

test('SectionNavigation_WithSubmitPanelAsRightColumn_ShouldOnlyBringItIntoViewAndNeverFollowIt', () => {
  const { state, env } = fakeScroller();
  const nav = new SectionNavigation(env);
  const log: string[] = [];
  const a = sectionEl('a', log);
  const b = sectionEl('b', log);
  state.boxes.set(a, { top: 0, bottom: 300 });
  state.boxes.set(b, { top: 300, bottom: 700 });
  nav.register('a', a);
  nav.register('b', b);
  const column = panelEl(log, { submit: true });
  state.boxes.set(column, { top: 90, bottom: 1000 });
  nav.registerPanelTarget(SUBMIT_PANEL_ANCHOR, column);
  state.view = { top: 350, bottom: 950, atTop: false, atBottom: false };
  state.onScroll();
  expect(nav.activeId).toBe('b');
  nav.jumpTo(SUBMIT_PANEL_ANCHOR);
  expect(log).toContain('scroll {"block":"nearest","behavior":"smooth"}');
  expect(log).toContain('focus submit {"preventScroll":true}');
  expect(nav.activeId).toBe(SUBMIT_PANEL_ANCHOR);
  state.view = { top: 0, bottom: 600, atTop: true, atBottom: false };
  state.onScroll();
  expect(nav.activeId).toBe(SUBMIT_PANEL_ANCHOR);
  state.onUserScroll();
  expect(nav.activeId).toBe('a');
});

test('SectionNavigation_WhenEndOfFormIsReached_ShouldHighlightTheSubmitPanel', () => {
  const { state, env } = fakeScroller();
  const nav = new SectionNavigation(env);
  const els = [sectionEl('a', []), sectionEl('b', []), panelEl([])];
  [[0, 400], [400, 800], [800, 1000]].forEach(([top, bottom], i) => state.boxes.set(els[i], { top, bottom }));
  nav.register('a', els[0]);
  nav.register('b', els[1]);
  nav.registerPanel(SUBMIT_PANEL_ANCHOR, els[2]);
  state.view = { top: 400, bottom: 1000, atTop: false, atBottom: true };
  state.onScroll();
  expect(nav.activeId).toBe(SUBMIT_PANEL_ANCHOR);
});

test('SectionNavigation_WhenOldPanelIsDestroyedAfterItsReplacement_ShouldKeepTheReplacement', () => {
  const nav = new SectionNavigation(() => null);
  const log: string[] = [];
  const first = panelEl(log, { submit: true });
  const second = panelEl(log, { submit: true });
  nav.registerPanelTarget(SUBMIT_PANEL_ANCHOR, first);
  nav.registerPanelTarget(SUBMIT_PANEL_ANCHOR, second);
  nav.registerPanelTarget(SUBMIT_PANEL_ANCHOR, null, first);
  nav.jumpTo(SUBMIT_PANEL_ANCHOR);
  expect(log.filter((l) => l.startsWith('focus'))).toHaveLength(1);
});

