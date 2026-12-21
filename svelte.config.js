import { fileURLToPath } from 'node:url';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config & { alias: Record<string, string> }} */
const config = {
  preprocess: vitePreprocess(),
  // CONTRACT(Svelte): @sveltejs/package 3 resolves only the aliases named here, so `$lib` imports
  // become relative paths in dist/.
  alias: { $lib: fileURLToPath(new URL('./src/lib', import.meta.url)) },
};

export default config;
