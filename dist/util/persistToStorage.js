// WHY: the stored value is restored only when the bound value is empty, so a stale copy never
// overwrites a parent-populated value such as server-loaded edit data. A null `key` makes the
// action a no-op, so callers need no branching.
const DEBOUNCE_MS = 300;
export function persistToStorage(node, options) {
    let timer = null;
    let activeKey = null;
    function cancelTimer() {
        if (timer !== null) {
            clearTimeout(timer);
            timer = null;
        }
    }
    function write(key, getValue) {
        cancelTimer();
        timer = setTimeout(() => {
            try {
                window.localStorage.setItem(key, getValue());
            }
            catch {
                // CONTRACT(Browser): storage can refuse (quota exceeded, private mode); nothing is kept then.
            }
        }, DEBOUNCE_MS);
    }
    let writeHandler = null;
    function attachListeners(key, getValue) {
        writeHandler = () => write(key, getValue);
        node.addEventListener('input', writeHandler);
        node.addEventListener('change', writeHandler);
    }
    function detachListeners() {
        if (writeHandler !== null) {
            node.removeEventListener('input', writeHandler);
            node.removeEventListener('change', writeHandler);
            writeHandler = null;
        }
    }
    function restore(key, setValue, getValue) {
        try {
            const stored = window.localStorage.getItem(key);
            if (stored !== null) {
                const current = getValue();
                if (current === '' || current === null || current === undefined) {
                    setValue(stored);
                    // CONTRACT(Svelte): writing a $bindable prop from an action during mount does not reliably repaint
                    // the bound input, whose binding effect already ran; set node.value too.
                    if ('value' in node) {
                        node.value = stored;
                    }
                }
            }
        }
        catch {
            // CONTRACT(Browser): storage can refuse (quota exceeded, private mode); nothing is restored then.
        }
    }
    function setup(opts) {
        if (!opts.key || typeof window === 'undefined') {
            return;
        }
        activeKey = opts.key;
        restore(opts.key, opts.setValue, opts.getValue);
        attachListeners(opts.key, opts.getValue);
    }
    function teardown() {
        cancelTimer();
        detachListeners();
        activeKey = null;
    }
    setup(options);
    return {
        update(newOptions) {
            const newKey = newOptions.key ?? null;
            if (newKey === activeKey) {
                // WHY: the component may pass fresh closures each render, so re-attach to capture the latest
                // getValue; a same-key update is a re-render, not a fresh mount, so nothing is restored.
                if (newKey === null)
                    return;
                cancelTimer();
                detachListeners();
                attachListeners(newKey, newOptions.getValue);
                return;
            }
            teardown();
            setup(newOptions);
        },
        destroy() {
            teardown();
        },
    };
}
