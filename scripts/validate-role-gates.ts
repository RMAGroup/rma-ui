// WHY: a reduced copy of the apps' check; the rules are in roleGateRules.ts. Strict and whole-repo.

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { isCheckedPath, scanSource } from './roleGateRules';

const TOOL = 'validate-role-gates';
const ROOT = resolve(import.meta.dir, '..');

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
for (const abs of await sourceFiles(resolve(ROOT, 'src'))) {
  const rel = relative(ROOT, abs).replace(/\\/g, '/');
  if (!isCheckedPath(rel)) continue;
  files++;
  for (const v of scanSource(rel, await readFile(abs, 'utf8'))) {
    bad++;
    console.error(`${TOOL}: ${v.file}:${v.line} ${v.message}`);
  }
}
console.log(`${TOOL}: ${files} files, ${bad} finding(s).`);
if (bad > 0) process.exit(1);
