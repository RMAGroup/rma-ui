// WHY: strict and whole-repo, and a stale exception fails too; the rules are in personNameRules.ts
// and the exceptions, each with a reason, in personNameExceptions.ts.

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { PERSON_NAME_EXCEPTIONS } from './personNameExceptions';
import { applyExceptions, findPersonNameFindings, isCheckedPath } from './personNameRules';

const TOOL = 'validate-person-names';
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

const findings = [];
let files = 0;
for (const abs of await sourceFiles(SRC)) {
  const rel = relative(ROOT, abs).replace(/\\/g, '/');
  if (!isCheckedPath(rel)) continue;
  files++;
  findings.push(...findPersonNameFindings(rel, await readFile(abs, 'utf8')));
}

const result = applyExceptions(findings, PERSON_NAME_EXCEPTIONS);
console.log(
  `${TOOL}: ${files} files, ${findings.length} person-name finding(s), ${result.used.length} of ` +
    `${PERSON_NAME_EXCEPTIONS.length} listed exceptions used.`,
);

let bad = 0;
for (const f of result.failing) {
  bad++;
  console.error(
    `${TOOL}: ${f.file}:${f.line} [${f.rule}] ${f.detail}\n` +
      '  A person\'s name opens the person slideout: render <PersonName id name />, or type the column ' +
      '`person: (row) => id` / `people:`. A null id prints the name as plain text through the same component, so a missing id needs no exception.',
  );
}
for (const e of result.stale) {
  bad++;
  console.error(`${TOOL}: stale exception ${e.file} [${e.rule}] "${e.match}" matches nothing; delete it from scripts/personNameExceptions.ts.`);
}
if (bad > 0) process.exit(1);
