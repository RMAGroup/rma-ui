// WHY: strict and whole-repo, not the apps' ratchet: the package holds only a few buttons, so any
// finding is a defect. svelte-check fails a Button that declares neither or both of `operationName`
// and `ungated`; this checks the rest (mutationButtonRules.ts). A button with nothing to gate takes
// <!-- mutation-button: reviewed - <why> --> on the line above.

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { findMutationButtons, isCheckedPath, MARKER_FORMAT } from './mutationButtonRules';

const TOOL = 'validate-mutation-buttons';
const ROOT = resolve(import.meta.dir, '..');

async function svelteFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') out.push(...(await svelteFiles(full)));
    } else if (entry.name.endsWith('.svelte')) out.push(full);
  }
  return out;
}

function describeFinding(f: ReturnType<typeof findMutationButtons>[number]): string {
  if (f.ungatedMutation) return '<Button ungated disabledWhenReadOnly>: name the mutation with operationName={...} instead of ungated';
  if (f.bareMarker) return `the reviewed marker above this <Button> has no reason - write ${MARKER_FORMAT}`;
  if (f.missingReadOnly) return `<Button operationName> has no disabledWhenReadOnly; if it must work while read-only, write ${MARKER_FORMAT} on the line above`;
  return `<Button disabledWhenReadOnly | operationName> has no disabled= prop; if there is nothing to gate, write ${MARKER_FORMAT} on the line above`;
}

let files = 0;
let bad = 0;
for (const abs of await svelteFiles(resolve(ROOT, 'src'))) {
  const rel = relative(ROOT, abs).replace(/\\/g, '/');
  if (!isCheckedPath(rel)) continue;
  files++;
  for (const f of findMutationButtons(rel, await readFile(abs, 'utf8'))) {
    bad++;
    console.error(`${TOOL}: ${rel}:${f.line} [mutation-button] ${describeFinding(f)}`);
  }
}
console.log(`${TOOL}: ${files} .svelte files, ${bad} finding(s).`);
if (bad > 0) process.exit(1);
