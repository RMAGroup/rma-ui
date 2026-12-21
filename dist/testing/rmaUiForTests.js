import { configureRmaUi } from '../rmaUi';
// WHY: a test renders a component outside any app, so it gets a router that builds plain hrefs, a
// user who may do everything, and vp-client's display; `options` replaces any of those sections.
export function configureRmaUiForTests(options = {}) {
    configureRmaUi({
        ...options,
        access: { canPerform: () => true, loaded: () => true, ...options.access },
    });
}
