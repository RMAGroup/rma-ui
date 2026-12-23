import { tabOf } from './recordTabs';
// WHY: a record page pins its overview and shows one section at a time as a tab; the open tab is
// in the address and remembered on the device, per kind of record.
function read(key) {
    try {
        return typeof window === 'undefined' ? null : window.localStorage.getItem(key);
    }
    catch {
        // CONTRACT(Browser): storage can refuse (private mode); no tab is remembered then.
        return null;
    }
}
function write(key, tab) {
    try {
        window.localStorage.setItem(key, tab);
    }
    catch {
        // CONTRACT(Browser): storage can refuse (quota, private mode); the choice is not kept then.
    }
}
export class RecordTabs {
    key;
    tabs;
    section;
    restoreOnEnterOnly;
    remembered = $state(null);
    /** WHY: on a phone the overview folds to one line until it is opened. */
    overviewOpen = $state(false);
    active = $derived.by(() => tabOf(this.tabs(), this.section(), this.remembered));
    constructor(key, tabs, section, 
    /** WHY: true keeps the tab a record opened with until `enter`, so Back to the address without a section shows it
     *  again; false (the default) follows every choice at once. */
    restoreOnEnterOnly = false) {
        this.key = key;
        this.tabs = tabs;
        this.section = section;
        this.restoreOnEnterOnly = restoreOnEnterOnly;
        this.remembered = read(key);
    }
    /** WHY: another record of this kind is shown: it opens on the tab chosen last. */
    enter = () => {
        this.remembered = read(this.key);
    };
    choose = (tab) => {
        if (!this.restoreOnEnterOnly)
            this.remembered = tab;
        write(this.key, tab);
    };
    toggleOverview = () => {
        this.overviewOpen = !this.overviewOpen;
    };
}
