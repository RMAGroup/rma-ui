// WHY: keep both headers on the page, never inside a slideout or dialog: the action restores the
// fallback when its element leaves, so a header inside a slideout would reset the tab title when the
// slideout closes.
export function detailTabTitle(kind, kindDetail, title, appTitle) {
    const kindPart = kindDetail ? `${kind} ${kindDetail}` : kind;
    // WHY: before the record loads the page's title is the kind itself; do not say it twice.
    const head = title.trim() === '' || title === kind ? kindPart : `${kindPart} · ${title}`;
    return `${head} — ${appTitle}`;
}
export function listTabTitle(listName, appTitle) {
    return `${listName} — ${appTitle}`;
}
export function documentTitle(_node, params) {
    let fallback = params.fallback;
    const set = (value) => {
        if (typeof document !== 'undefined')
            document.title = value;
    };
    set(params.title);
    return {
        update(next) {
            fallback = next.fallback;
            set(next.title);
        },
        destroy() {
            set(fallback);
        },
    };
}
