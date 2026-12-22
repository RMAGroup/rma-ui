// WHY: strict and whole-repo, so a new finding fails at once. The rules live in the skill
// `naming-actions-and-pages`; an element that must break one takes on the line above:
//   <!-- ui-copy: reviewed - <why> -->

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import {
  findFormWordFindings,
  findScriptLabelFindings,
  findUiCopyFindings,
  isCheckedPath,
  isCheckedScriptPath,
} from './uiCopyRules';

const TOOL = 'validate-ui-copy';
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
  if (!isCheckedPath(rel) && !isCheckedScriptPath(rel)) continue;
  files++;
  const text = await readFile(abs, 'utf8');
  for (const f of [
    ...findUiCopyFindings(rel, text),
    ...findScriptLabelFindings(rel, text),
    ...findFormWordFindings(rel, text),
  ]) {
    bad++;
    console.error(`${TOOL}: ${rel}:${f.line} [${f.rule}] ${f.detail}`);
  }
}
console.log(`${TOOL}: ${files} files, ${bad} finding(s).`);
if (bad > 0) {
  console.error(
    `${TOOL}: the rules and the action lexicon are in .claude/skills/naming-actions-and-pages/SKILL.md. ` +
      'An element that must break a rule takes <!-- ui-copy: reviewed - <why> --> on the line above.',
  );
  process.exit(1);
}
