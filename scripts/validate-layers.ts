// WHY: code is filed by what it is and depends only downward; the rules are in layerRules.ts.
// Strict and whole-repo over src/lib, test files skipped.

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { analyseLayers } from './layerRules';

const TOOL = 'validate-layers';
const ROOT = resolve(import.meta.dir, '..');
const LIB_DIR = resolve(ROOT, 'src/lib');
const TEST_FILE = /\.test(Effects)?\.(svelte\.)?ts$/;

async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') out.push(...(await walk(full)));
    } else if ((entry.name.endsWith('.ts') || entry.name.endsWith('.svelte')) && !TEST_FILE.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

let files = 0;
let failing = 0;
for (const abs of (await walk(LIB_DIR)).sort()) {
  const rel = relative(ROOT, abs).replace(/\\/g, '/');
  files++;
  for (const f of analyseLayers(rel, await readFile(abs, 'utf8'))) {
    failing++;
    console.error(`${TOOL}: ${rel}:${f.line} [${f.kind}] ${f.detail}`);
  }
}
console.log(`${TOOL}: ${files} files; ${failing} finding(s)`);
if (failing > 0) {
  console.error(`${TOOL}: the tiers are listed at the top of scripts/layerRules.ts.`);
  process.exit(1);
}
