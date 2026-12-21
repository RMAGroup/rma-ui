/// <reference types="bun" />
// CONTRACT(Bun): Bun resolves bare `svelte` to index-server.js (no "browser" condition), where
// `untrack` just calls its function and `tick` / `flushSync` are no-ops, so a test could not tell a
// tracked read from an untracked one. The preload points `svelte` at the client runtime, which the
// rune modules compiled below already use. Tests only; the app is compiled by Vite.
import { plugin } from 'bun';
import { createRequire } from 'node:module';
import { compile, compileModule } from 'svelte/compiler';

const svelteClient = createRequire(import.meta.url).resolve('svelte/internal/client').replace(
  /internal\/client\/index\.js$/,
  'index-client.js',
);
const svelteServer = svelteClient.replace(/index-client\.js$/, 'index-server.js');

const transpiler = new Bun.Transpiler({ loader: 'ts' });

plugin({
  name: 'svelte-rune-modules',
  setup(build) {
    // CONTRACT(Svelte): context belongs to the component being rendered, and tests render on the server
    // runtime, so setContext/getContext go there even from a rune module (providePanelDownload); the
    // client runtime would see no component and throw.
    build.module('svelte', () => ({
      contents: `export * from ${JSON.stringify(svelteClient)};
export { getAllContexts, getContext, hasContext, setContext } from ${JSON.stringify(svelteServer)};`,
      loader: 'js',
    }));
    build.onLoad({ filter: /\.svelte\.(ts|js)$/ }, async ({ path }) => {
      const js = transpiler.transformSync(await Bun.file(path).text());
      const { js: compiled } = compileModule(js, { filename: path, generate: 'client' });
      return { contents: compiled.code, loader: 'js' };
    });
    // WHY: components compile for the server so a test reads markup from `render` without a DOM.
    build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => {
      const { js } = compile(await Bun.file(path).text(), { filename: path, generate: 'server', dev: false });
      return { contents: js.code, loader: 'js' };
    });
  },
});

// WHY: every test file starts from the test configuration (an open router, a user who may do
// everything); a test that needs another one calls configureRmaUiForTests itself. The path is a
// variable so `tsc -p scripts` does not follow it into .svelte types it cannot read.
const testing = '../src/lib/testing/rmaUiForTests';
const { configureRmaUiForTests } = (await import(testing)) as { configureRmaUiForTests: () => void };
configureRmaUiForTests();
