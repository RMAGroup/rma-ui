// WHY: a pure type, so a page's view helper can build the lines without importing a component.

export interface ChecklistItem {
  key: string;
  label: string;
  note?: string;
  section?: string;
  done: boolean;
  /** WHY: hidden with its room kept: the line is about a state the page is not showing yet. */
  held?: boolean;
}
