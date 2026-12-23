import { tick, untrack } from 'svelte';
import { decideRecordLayout, layoutKeyOf } from './recordLayoutFit';
import { scrollBehavior } from './motion';
import { isLinkToSection } from './recordTabs';
const RESIZE_SETTLE_MS = 150;
/** WHY: the next record of a kind opens in the layout the last one settled on, so the page does not swap on every visit. */
const lastLayoutOfKind = new Map();
/** WHY: a panel or a confirm that is open, or a field being typed in, on the record. */
function isReaderBusy() {
    if (typeof document === 'undefined' || typeof document.querySelector !== 'function')
        return false;
    if (document.querySelector('.slide-out-panel, .record-body .inline-confirm'))
        return true;
    return !!document.activeElement?.closest?.('.record-body :is(input, textarea, select, [contenteditable])');
}
// WHY: a record page shows its sections on one page while they fit above the fold and in tabs under the
// pinned overview when they do not. The one-page layout is drawn to measure it, in the task that draws it, so a
// load never paints both. The open tab is never swapped out to measure again: a resize while in tabs works from
// the last measurement of that record, moved by how much the window height changed.
export class RecordLayoutOrchestrator {
    kind;
    signature;
    layout = $state('tabs');
    decidedKey = $state(null);
    width = $state(0);
    height = $state(0);
    known = null;
    decidedRecord = null;
    busy;
    scrolledFor = '';
    /** WHY: names the record once everything the page needs has loaded; null while it is still coming or the page is left. */
    record = $derived.by(() => this.signature());
    section = $derived.by(() => this.hashSection());
    hashSection;
    version;
    /** WHY: what the sections show, apart from the record: a save changes it, a click on a toggle does not. */
    dataVersion = $derived.by(() => this.version());
    key = $derived(this.record === null ? null : layoutKeyOf(this.record, this.width, this.height));
    /** WHY: the key the sections must be measured for; null when there is nothing to measure. */
    pendingKey = $derived(this.key !== null && this.key !== this.decidedKey ? this.key : null);
    settled = $derived(this.key !== null && this.key === this.decidedKey);
    settledKey = $derived(this.settled ? this.key : null);
    /** WHY: while a choice is pending the sections are drawn on one page to be measured. One of the two is always
     *  true: a record is never left without its sections while a choice is waited for. */
    showAllSections = $derived(this.layout === 'one-page' || this.pendingKey !== null);
    showTabs = $derived(!this.showAllSections);
    constructor(kind, signature, options = {}) {
        this.kind = kind;
        this.signature = signature;
        this.busy = options.busy ?? isReaderBusy;
        this.hashSection = options.hashSection ?? (() => null);
        this.version = options.version ?? (() => '');
        this.layout = lastLayoutOfKind.get(kind) ?? 'tabs';
        if (typeof document === 'undefined' || typeof window === 'undefined')
            return;
        $effect.root(() => {
            $effect(() => {
                if (this.record === null)
                    return;
                return untrack(() => this.followWindowSize());
            });
            $effect(() => {
                const record = this.record;
                const section = this.section;
                const onOnePage = this.settled && this.layout === 'one-page';
                if (record === null)
                    untrack(() => this.forgetScroll());
                else if (section && onOnePage)
                    untrack(() => void this.scrollOnce(`${record}|${section}`));
            });
        });
    }
    report = (key, measurement) => {
        if (key !== this.key || this.record === null)
            return;
        this.known = { ...measurement, record: this.record, windowHeight: this.height, windowWidth: this.width };
        this.decide(key, measurement);
    };
    setWindow = (width, height) => {
        this.width = width;
        this.height = height;
        this.decideWithoutMeasuring();
    };
    decide(key, measurement) {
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
    decideWithoutMeasuring() {
        const known = this.known;
        const key = this.key;
        if (this.layout !== 'tabs' || !known || key === null || key === this.decidedKey || known.record !== this.record)
            return;
        if (known.windowWidth !== this.width)
            return;
        const estimate = { contentHeight: known.contentHeight, availableHeight: known.availableHeight + (this.height - known.windowHeight) };
        if (decideRecordLayout('tabs', estimate) === 'tabs')
            this.decide(key, estimate);
    }
    followWindowSize() {
        let timer;
        const onResize = () => {
            clearTimeout(timer);
            timer = setTimeout(() => this.setWindow(window.innerWidth, window.innerHeight), RESIZE_SETTLE_MS);
        };
        this.setWindow(window.innerWidth, window.innerHeight);
        const onClick = (event) => this.landAgainOnSectionLink(event);
        window.addEventListener('resize', onResize);
        document.addEventListener('click', onClick);
        return () => {
            clearTimeout(timer);
            window.removeEventListener('resize', onResize);
            document.removeEventListener('click', onClick);
        };
    }
    /** WHY: a link's section is scrolled to once per record and section, so a resize never jumps the page back. */
    claimScroll = (landing) => {
        if (landing === this.scrolledFor)
            return false;
        this.scrolledFor = landing;
        return true;
    };
    /** WHY: leaving the record forgets where it scrolled, so coming back to the same link scrolls again. */
    forgetScroll = () => {
        this.scrolledFor = '';
    };
    /** WHY: a click on the link to the section already in the address changes nothing the page can see. */
    landAgainOnSectionLink(event) {
        const link = event.target instanceof Element ? event.target.closest('a') : null;
        if (!link || !isLinkToSection(link, location.pathname, this.section))
            return;
        this.forgetScroll();
        if (this.record !== null && this.settled && this.layout === 'one-page')
            void this.scrollOnce(`${this.record}|${this.section}`);
    }
    async scrollOnce(landing) {
        if (!this.claimScroll(landing))
            return;
        await tick();
        const section = landing.slice(landing.indexOf('|') + 1);
        document.querySelector(`[data-record-section="${CSS.escape(section)}"]`)?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    }
}
