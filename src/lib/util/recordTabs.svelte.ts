import { tabOf } from './recordTabs';

// WHY: a record page pins its overview and shows one section at a time as a tab; the open tab is
// in the address and remembered on the device, per kind of record.
function read(key: string): string | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage.getItem(key);
  } catch {
    // CONTRACT(Browser): storage can refuse (private mode); no tab is remembered then.
    return null;
  }
}

function write(key: string, tab: string): void {
  try {
    window.localStorage.setItem(key, tab);
  } catch {
    // CONTRACT(Browser): storage can refuse (quota, private mode); the choice is not kept then.
  }
}

export class RecordTabs<T extends string> {
  private remembered = $state<string | null>(null);
  /** WHY: on a phone the overview folds to one line until it is opened. */
  overviewOpen = $state(false);

  readonly active: T = $derived.by(() => tabOf(this.tabs(), this.section(), this.remembered));

  constructor(
    private readonly key: string,
    private readonly tabs: () => readonly T[],
    private readonly section: () => string | null,
    /** WHY: true keeps the tab a record opened with until `enter`, so Back to the address without a section shows it
     *  again; false (the default) follows every choice at once. */
    private readonly restoreOnEnterOnly = false,
  ) {
    this.remembered = read(key);
  }

  /** WHY: another record of this kind is shown: it opens on the tab chosen last. */
  enter = (): void => {
    this.remembered = read(this.key);
  };

  choose = (tab: string): void => {
    if (!this.restoreOnEnterOnly) this.remembered = tab;
    write(this.key, tab);
  };

  toggleOverview = (): void => {
    this.overviewOpen = !this.overviewOpen;
  };
}
