function fillParams(path, params = {}) {
    return path.replace(/:([A-Za-z0-9_]+)/g, (_, name) => encodeURIComponent(params[name] ?? ''));
}
function searchText(search) {
    if (search === undefined)
        return '';
    const text = typeof search === 'string' ? search.replace(/^\?/, '') : new URLSearchParams(Object.entries(search).map(([k, v]) => [k, String(v)])).toString();
    return text === '' ? '' : `?${text}`;
}
// WHY: access fails closed, so an app that forgets to configure shows no gated button; the server
// stays authoritative either way.
function defaults() {
    return {
        router: {
            pathname: () => globalThis.location?.pathname ?? '/',
            navigate: (href) => globalThis.location?.assign(href),
            href: (path, options) => fillParams(path, options?.params) + searchText(options?.search),
            canOpen: () => true,
        },
        access: {
            canPerform: () => false,
            loaded: () => false,
            afterAction: { locked: false, notice: undefined },
        },
        app: { readOnlyMode: () => false, title: () => '' },
        detailKinds: {},
        components: {},
        display: { copyOnClick: false, tableNamesShort: false },
    };
}
let config = defaults();
export function configureRmaUi(options) {
    const base = defaults();
    config = {
        router: { ...base.router, ...options.router },
        access: { ...base.access, ...options.access },
        app: { ...base.app, ...options.app },
        detailKinds: options.detailKinds ?? base.detailKinds,
        components: { ...base.components, ...options.components },
        display: { ...base.display, ...options.display },
    };
}
export function rmaUi() {
    return config;
}
