// WHY: strict over the whole tree, with no ratchet and no escape comment; the rule and its one
// exception live in nativeControlRules.ts and the skill `building-forms`.

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { findNativeControls, isCheckedPath, REPLACEMENT } from './nativeControlRules';
import { ROOT } from './ratchetGit';

const TOOL = 'validate-native-controls';
const SRC = resolve(ROOT, 'src');

async function svelteFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') out.push(...(await svelteFiles(full)));
    } else if (entry.name.endsWith('.svelte')) {
      out.push(full);
    }
  }
  return out;
}

async function main() {
  let files = 0;
  let bad = 0;
  for (const abs of await svelteFiles(SRC)) {
    const rel = relative(ROOT, abs).replace(/\\/g, '/');
    if (!isCheckedPath(rel)) continue;
    files++;
    for (const f of findNativeControls(rel, await readFile(abs, 'utf8'))) {
      bad++;
      console.log(`::error file=${rel},line=${f.line}::[native-${f.tag}] raw <${f.tag}> - use ${REPLACEMENT[f.tag]}`);
    }
  }
  console.log(`${TOOL}: ${files} .svelte files outside the wrappers, ${bad} raw control(s).`);
  if (bad > 0) {
    console.error(
      `${TOOL}: when a wrapper lacks something, add a named prop to it in src/lib/components/elements/ ` +
        '(svelte-components.html#no-raw-elements); never fall back to the raw element.',
    );
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`[ERROR in ${TOOL}]`, err instanceof Error ? err.message : err);
  process.exit(1);
});
