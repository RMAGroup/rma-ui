import { configureRmaUi, type RmaUiOptions } from '$lib/rmaUi';

// WHY: a test renders a component outside any app, so it gets a router that builds plain hrefs, a
// user who may do everything, and vp-client's display; `options` replaces any of those sections.
export function configureRmaUiForTests(options: RmaUiOptions = {}): void {
  configureRmaUi({
    ...options,
    access: { canPerform: () => true, loaded: () => true, ...options.access },
  });
}
