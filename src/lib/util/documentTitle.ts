// WHY: keep both headers on the page, never inside a slideout or dialog: the action restores the
// fallback when its element leaves, so a header inside a slideout would reset the tab title when the
// slideout closes.

export function detailTabTitle(kind: string, kindDetail: string | undefined, title: string, appTitle: string): string {
  const kindPart = kindDetail ? `${kind} ${kindDetail}` : kind;
  // WHY: before the record loads the page's title is the kind itself; do not say it twice.
  const head = title.trim() === '' || title === kind ? kindPart : `${kindPart} · ${title}`;
  return `${head} — ${appTitle}`;
}

export function listTabTitle(listName: string, appTitle: string): string {
  return `${listName} — ${appTitle}`;
}

export interface DocumentTitleParams {
  title: string;
  /** WHY: a page with no header is never left with a stale title. */
  fallback: string;
}

export function documentTitle(_node: HTMLElement, params: DocumentTitleParams) {
  let fallback = params.fallback;
  const set = (value: string) => {
    if (typeof document !== 'undefined') document.title = value;
  };
  set(params.title);
  return {
    update(next: DocumentTitleParams) {
      fallback = next.fallback;
      set(next.title);
    },
    destroy() {
      set(fallback);
    },
  };
}
