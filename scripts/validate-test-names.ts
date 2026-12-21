// WHY: strict over every *.test.ts in src/ and scripts/; the rule is in testNameRules.ts and the
// skill `writing-client-tests`.

import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findTestNameProblems } from './testNameRules';

const TOOL = 'validate-test-names';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

async function testFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') out.push(...(await testFiles(full)));
    } else if (entry.name.endsWith('.test.ts')) {
      out.push(full);
    }
  }
  return out;
}

async function main() {
  let files = 0;
  let bad = 0;
  for (const dir of ['src', 'scripts']) {
    for (const abs of await testFiles(resolve(ROOT, dir))) {
      files++;
      const rel = relative(ROOT, abs).replace(/\\/g, '/');
      for (const p of findTestNameProblems(await readFile(abs, 'utf8'))) {
        bad++;
        console.log(`${rel}:${p.line}  ${p.name}  ${p.problem}`);
      }
    }
  }
  console.log(`${TOOL}: ${files} test files, ${bad} problem(s).`);
  if (bad > 0) {
    console.error(`${TOOL}: name tests {ThingUnderTest}_{Opener}{Scenario}_Should{Expected} (writing-client-tests skill).`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`[ERROR in ${TOOL}]`, err instanceof Error ? err.message : err);
  process.exit(1);
});
