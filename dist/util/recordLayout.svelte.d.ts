import { type RecordLayout, type RecordMeasurement } from './recordLayoutFit';
export declare class RecordLayoutOrchestrator {
    private readonly kind;
    private readonly signature;
    layout: RecordLayout;
    private decidedKey;
    private width;
    private height;
    private known;
    private decidedRecord;
    private readonly busy;
    private scrolledFor;
    /** WHY: names the record once everything the page needs has loaded; null while it is still coming or the page is left. */
    private readonly record;
    private readonly section;
    private readonly hashSection;
    private readonly version;
    /** WHY: what the sections show, apart from the record: a save changes it, a click on a toggle does not. */
    readonly dataVersion: string;
    private readonly key;
    /** WHY: the key the sections must be measured for; null when there is nothing to measure. */
    readonly pendingKey: string;
    readonly settled: boolean;
    readonly settledKey: string;
    /** WHY: while a choice is pending the sections are drawn on one page to be measured. One of the two is always
     *  true: a record is never left without its sections while a choice is waited for. */
    readonly showAllSections: boolean;
    readonly showTabs: boolean;
    constructor(kind: string, signature: () => string | null, options?: {
        hashSection?: () => string | null;
        version?: () => string;
        busy?: () => boolean;
    });
    report: (key: string, measurement: RecordMeasurement) => void;
    setWindow: (width: number, height: number) => void;
    private decide;
    /** WHY: a taller or shorter window on tabs that still cannot hold the sections needs no measuring, so the open tab
     *  stays mounted. A different width changes how tall the sections are, and a window that may hold them has to
     *  be measured with them drawn. */
    private decideWithoutMeasuring;
    private followWindowSize;
    /** WHY: a link's section is scrolled to once per record and section, so a resize never jumps the page back. */
    claimScroll: (landing: string) => boolean;
    /** WHY: leaving the record forgets where it scrolled, so coming back to the same link scrolls again. */
    forgetScroll: () => void;
    /** WHY: a click on the link to the section already in the address changes nothing the page can see. */
    private landAgainOnSectionLink;
    private scrollOnce;
}
