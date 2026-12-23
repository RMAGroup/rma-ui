import { tick, untrack } from 'svelte';
import { decideRecordLayout, layoutKeyOf, type RecordLayout, type RecordMeasurement } from '$lib/util/recordLayoutFit';
import { scrollBehavior } from '$lib/util/motion';
import { isLinkToSection } from '$lib/util/recordTabs';

const RESIZE_SETTLE_MS = 150;

/** WHY: the next record of a kind opens in the layout the last one settled on, so the page does not swap on every visit. */
const lastLayoutOfKind = new Map<string, RecordLayout>();

/** WHY: a panel or a confirm that is open, or a field being typed in, on the record. */
function isReaderBusy(): boolean {
  if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return false;
  if (document.querySelector('.slide-out-panel, .record-body .inline-confirm')) return true;
  return !!document.activeElement?.closest?.('.record-body :is(input, textarea, select, [contenteditable])');
}

interface KnownMeasurement extends RecordMeasurement {
  record: string;
  windowHeight: number;
  windowWidth: number;
}

// WHY: a record page shows its sections on one page while they fit above the fold and in tabs under the
// pinned overview when they do not. The one-page layout is drawn to measure it, in the task that draws it, so a
// load never paints both. The open tab is never swapped out to measure again: a resize while in tabs works from
// the last measurement of that record, moved by how much the window height changed.
export class RecordLayoutOrchestrator {
  layout = $state<RecordLayout>('tabs');
  private decidedKey = $state<string | null>(null);
  private width = $state(0);
  private height = $state(0);
  private known: KnownMeasurement | null = null;
  private decidedRecord: string | null = null;
  private readonly busy: () => boolean;
  private scrolledFor = '';

  /** WHY: names the record once everything the page needs has loaded; null while it is still coming or the page is left. */
  private readonly record = $derived.by(() => this.signature());
  private readonly section = $derived.by(() => this.hashSection());
  private readonly hashSection: () => string | null;
  private readonly version: () => string;

  /** WHY: what the sections show, apart from the record: a save changes it, a click on a toggle does not. */
  readonly dataVersion = $derived.by(() => this.version());

  private readonly key = $derived(this.record === null ? null : layoutKeyOf(this.record, this.width, this.height));

  /** WHY: the key the sections must be measured for; null when there is nothing to measure. */
  readonly pendingKey = $derived(this.key !== null && this.key !== this.decidedKey ? this.key : null);
  readonly settled = $derived(this.key !== null && this.key === this.decidedKey);
  readonly settledKey = $derived(this.settled ? this.key : null);
  /** WHY: while a choice is pending the sections are drawn on one page to be measured. One of the two is always
   *  true: a record is never left without its sections while a choice is waited for. */
  readonly showAllSections = $derived(this.layout === 'one-page' || this.pendingKey !== null);
  readonly showTabs = $derived(!this.showAllSections);

  constructor(
    private readonly kind: string,
    private readonly signature: () => string | null,
    options: { hashSection?: () => string | null; version?: () => string; busy?: () => boolean } = {},
  ) {
    this.busy = options.busy ?? isReaderBusy;
    this.hashSection = options.hashSection ?? (() => null);
    this.version = options.version ?? (() => '');
    this.layout = lastLayoutOfKind.get(kind) ?? 'tabs';
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    $effect.root(() => {
      $effect(() => {
        if (this.record === null) return;
        return untrack(() => this.followWindowSize());
      });
      $effect(() => {
        const record = this.record;
        const section = this.section;
        const onOnePage = this.settled && this.layout === 'one-page';
        if (record === null) untrack(() => this.forgetScroll());
        else if (section && onOnePage) untrack(() => void this.scrollOnce(`${record}|${section}`));
      });
    });
  }

  report = (key: string, measurement: RecordMeasurement): void => {
    if (key !== this.key || this.record === null) return;
    this.known = { ...measurement, record: this.record, windowHeight: this.height, windowWidth: this.width };
    this.decide(key, measurement);
  };

  setWindow = (width: number, height: number): void => {
    this.width = width;
    this.height = height;
    this.decideWithoutMeasuring();
  };

  private decide(key: string, measurement: RecordMeasurement): void {
    const chosen = decideRecordLayout(this.layout, measurement);
    // WHY: a late answer or a resize never changes the layout under someone who has something open on the record.
    const hold = this.decidedRecord === this.record && this.busy();
    this.layout = hold ? this.layout : chosen;
    lastLayoutOfKind.set(this.kind, this.layout);
    this.decidedKey = key;
    this.decidedRecord = this.record;
  }

  /** WHY: a taller or shorter window on tabs that still cannot hold the sections needs no measuring, so the open tab
   *  stays mounted. A different width changes how tall the sections are, and a window that may hold them has to
   *  be measured with them drawn. */
  private decideWithoutMeasuring(): void {
    const known = this.known;
    const key = this.key;
    if (this.layout !== 'tabs' || !known || key === null || key === this.decidedKey || known.record !== this.record) return;
    if (known.windowWidth !== this.width) return;
    const estimate = { contentHeight: known.contentHeight, availableHeight: known.availableHeight + (this.height - known.windowHeight) };
    if (decideRecordLayout('tabs', estimate) === 'tabs') this.decide(key, estimate);
  }

  private followWindowSize(): () => void {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(() => this.setWindow(window.innerWidth, window.innerHeight), RESIZE_SETTLE_MS);
    };
    this.setWindow(window.innerWidth, window.innerHeight);
    const onClick = (event: MouseEvent) => this.landAgainOnSectionLink(event);
    window.addEventListener('resize', onResize);
    document.addEventListener('click', onClick);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('click', onClick);
    };
  }

  /** WHY: a link's section is scrolled to once per record and section, so a resize never jumps the page back. */
  claimScroll = (landing: string): boolean => {
    if (landing === this.scrolledFor) return false;
    this.scrolledFor = landing;
    return true;
  };

  /** WHY: leaving the record forgets where it scrolled, so coming back to the same link scrolls again. */
  forgetScroll = (): void => {
    this.scrolledFor = '';
  };

  /** WHY: a click on the link to the section already in the address changes nothing the page can see. */
  private landAgainOnSectionLink(event: MouseEvent): void {
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (!link || !isLinkToSection(link, location.pathname, this.section)) return;
    this.forgetScroll();
    if (this.record !== null && this.settled && this.layout === 'one-page') void this.scrollOnce(`${this.record}|${this.section}`);
  }

  private async scrollOnce(landing: string): Promise<void> {
    if (!this.claimScroll(landing)) return;
    await tick();
    const section = landing.slice(landing.indexOf('|') + 1);
    document.querySelector(`[data-record-section="${CSS.escape(section)}"]`)?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  }
}
