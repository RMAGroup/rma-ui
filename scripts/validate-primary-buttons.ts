// WHY: a page or form has at most one filled (primary) button, so its main action is the one blue fill;
// the rule is in primaryButtonRules.ts.

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { PRIMARY_LIMIT, isCheckedPath, primaryCount } from './primaryButtonRules';

const TOOL = 'validate-primary-buttons';
const ROOT = resolve(import.meta.dir, '..');
const SRC = resolve(ROOT, 'src');

async function sourceFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') out.push(...(await sourceFiles(full)));
    } else out.push(full);
  }
  return out;
}

let files = 0;
let bad = 0;
for (const abs of await sourceFiles(SRC)) {
  const rel = relative(ROOT, abs).replace(/\\/g, '/');
  if (!isCheckedPath(rel)) continue;
  files++;
  const n = primaryCount(await readFile(abs, 'utf8'));
  if (n > PRIMARY_LIMIT) {
    bad++;
    console.error(
      `${TOOL}: ${rel} renders ${n} primary buttons.\n` +
        '  One filled button per page or form, its main action; make the others type="default" (outline) or type="link".',
    );
  }
}
console.log(`${TOOL}: ${files} files, ${bad} with more than ${PRIMARY_LIMIT} primary button.`);
if (bad > 0) process.exit(1);
