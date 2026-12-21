import { getContext, setContext, untrack } from 'svelte';

export interface TableDownload {
  download: () => void;
  readonly canDownload: boolean;
  readonly title: string;
}

const PANEL_DOWNLOAD = Symbol('panel-download');

// WHY: a panel draws Download at its top right, beside the copy icon, for the table inside it; the
// table owns its rows, sort and shown columns, so it offers its download to the panel around it.
export class PanelDownload {
  /** WHY: raw, so the offer stays the object the table holds and its getters stay live. */
  table = $state.raw<TableDownload | null>(null);

  /** WHY: the first table offered keeps the icon; the returned function takes the offer back. */
  offer = (table: TableDownload): (() => void) => {
    untrack(() => {
      if (this.table === null) this.table = table;
    });
    return () => {
      if (untrack(() => this.table) === table) this.table = null;
    };
  };
}

export const providePanelDownload = (): PanelDownload => setContext(PANEL_DOWNLOAD, new PanelDownload());

export const panelDownloadAround = (): PanelDownload | undefined => getContext<PanelDownload | undefined>(PANEL_DOWNLOAD);
