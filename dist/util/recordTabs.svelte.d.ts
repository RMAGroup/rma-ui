export declare class RecordTabs<T extends string> {
    private readonly key;
    private readonly tabs;
    private readonly section;
    /** WHY: true keeps the tab a record opened with until `enter`, so Back to the address without a section shows it
     *  again; false (the default) follows every choice at once. */
    private readonly restoreOnEnterOnly;
    private remembered;
    /** WHY: on a phone the overview folds to one line until it is opened. */
    overviewOpen: boolean;
    readonly active: T;
    constructor(key: string, tabs: () => readonly T[], section: () => string | null, 
    /** WHY: true keeps the tab a record opened with until `enter`, so Back to the address without a section shows it
     *  again; false (the default) follows every choice at once. */
    restoreOnEnterOnly?: boolean);
    /** WHY: another record of this kind is shown: it opens on the tab chosen last. */
    enter: () => void;
    choose: (tab: string) => void;
    toggleOverview: () => void;
}
