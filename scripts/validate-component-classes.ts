// WHY: two checks over every .svelte under src/: a class a shared component emits, written outside
// src/lib/components/, fails (compose the component); a class written in two or more files fails
// unless KNOWN_CROSS_FILE_REPEATS lists it, and a listed class that stops repeating fails too, so
// the list only shrinks. componentClassRules.ts decides; this file reads, prints and exits.
// `--detail` lists each known-debt class. Rule: styling-conventions rule 5 and reviewing-code,
// "Shared Components Own Their Classes".

import { access, readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkRepo,
  COMPONENT_CLASS_OWNERS,
  COMPONENTS_DIR,
  describeOwner,
  describeSlice,
  KNOWN_CROSS_FILE_REPEATS,
  sliceLabel,
  type Slice,
} from './componentClassRules';

const TOOL = 'validate-component-classes';
const DETAIL = process.argv.includes('--detail');
const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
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

// WHY: a map entry for a missing component would ban a class nobody can still emit.
async function missingOwners(): Promise<string[]> {
  const missing: string[] = [];
  for (const owner of COMPONENT_CLASS_OWNERS) {
    for (const path of [owner.path, ...(owner.files ?? [])]) {
      try {
        await access(resolve(ROOT, path));
      } catch {
        missing.push(`${owner.component} (${path})`);
      }
    }
  }
  return missing;
}

async function main() {
  const missing = await missingOwners();
  if (missing.length > 0) {
    console.error(`${TOOL}: COMPONENT_CLASS_OWNERS names a component file that does not exist: ${missing.join(', ')}`);
    process.exit(1);
  }

  const sources = new Map<string, string>();
  for (const abs of await svelteFiles(SRC)) {
    sources.set(relative(ROOT, abs).replace(/\\/g, '/'), await readFile(abs, 'utf8'));
  }
  const result = checkRepo(sources);

  for (const f of result.ownerFindings) {
    const what = `[component-class] ${describeOwner(f)} - use <${f.component}> (extend it with a variant prop if it is close) instead of writing its class`;
    console.log(`::error file=${f.path},line=${f.line}::${what}`);
  }
  const split = Object.entries(result.usesByComponent)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([component, n]) => `${n} ${component}`)
    .join(', ');
  const uses = Object.values(result.usesByComponent).reduce((n, c) => n + c, 0);
  console.log(
    `${TOOL}: ${uses} uses of component-owned classes outside ${COMPONENTS_DIR} in ${result.ownerCheckedFiles} files` +
      `${split ? ` (${split})` : ''}; ${result.ownerFindings.length} failing.`,
  );

  const { repeats } = result;
  const examples = (files: string[]) => `${files.slice(0, 3).join(', ')}${files.length > 3 ? `, ... (${files.length} files)` : ''}`;
  for (const r of repeats.failing) {
    const leaks = r.leaks ?? [];
    const what = r.owner
      ? `${describeOwner({ classes: [r.token], component: r.owner.component, componentPath: r.owner.path })}, but ${leaks.join(', ')} ${leaks.length === 1 ? 'also writes' : 'also write'} it`
      : `\`${r.token}\` is written in ${r.files.length} files (${examples(r.files)})`;
    console.log(
      `::error file=${r.owner ? leaks[0] : r.files[0]}::[component-class-repeat] ${what}. A class in a second file means the markup ` +
        `was copied: use or extend the component that emits it, or extract one under ${COMPONENTS_DIR} and map its classes in ` +
        'COMPONENT_CLASS_OWNERS (scripts/componentClassRules.ts). Adding it to KNOWN_CROSS_FILE_REPEATS is not the fix.',
    );
  }
  for (const r of repeats.stale) {
    console.log(
      `::error file=scripts/componentClassRules.ts::[component-class-repeat] \`${r.token}\` (VP-98 ${sliceLabel(r.slice)}) no longer repeats - ` +
        'remove from KNOWN_CROSS_FILE_REPEATS',
    );
  }
  // WHY: known debt is the same list on every run, so it prints as one summary unless --detail.
  if (DETAIL) {
    for (const r of repeats.known) {
      console.log(
        `::warning file=${r.files[0]}::[component-class-repeat] known debt: \`${r.token}\` is written in ${r.files.length} files ` +
          `(${examples(r.files)}); ${describeSlice(r.slice)}`,
      );
    }
  }
  const bySlice = new Map<Slice, number>();
  for (const r of repeats.known) bySlice.set(r.slice, (bySlice.get(r.slice) ?? 0) + 1);
  const sliceSplit = [...bySlice]
    .sort(([a], [b]) => String(a).localeCompare(String(b)))
    .map(([slice, n]) => `${n} ${sliceLabel(slice)}`)
    .join(', ');
  console.log(
    `${TOOL}: ${repeats.failing.length + repeats.known.length} classes are written in 2+ files across ${result.scannedFiles} files: ` +
      `${repeats.known.length} known VP-98 debt (warnings${sliceSplit ? `: ${sliceSplit}` : ''}), ` +
      `${repeats.failing.length} new (failing), ${repeats.stale.length} stale debt entries (failing); ` +
      `${Object.keys(KNOWN_CROSS_FILE_REPEATS).length} entries in KNOWN_CROSS_FILE_REPEATS.` +
      `${!DETAIL && repeats.known.length > 0 ? ' Run with --detail to list each debt class.' : ''}`,
  );

  if (result.exitCode !== 0) {
    if (result.ownerFindings.length > 0) {
      console.error(
        `${TOOL}: ${result.ownerFindings.length} component-owned class(es) written outside their component. Compose the ` +
          'component instead of writing its class (see styling-conventions rule 5 and reviewing-code, ' +
          '"Shared Components Own Their Classes"), or extend it with a variant prop.',
      );
    }
    const repeatFailing = repeats.failing.length + repeats.stale.length;
    if (repeatFailing > 0) {
      console.error(
        `${TOOL}: ${repeatFailing} cross-file repeat finding(s). A class written in a second file belongs in a shared ` +
          'component (see reviewing-code, "Shared Components Own Their Classes"); KNOWN_CROSS_FILE_REPEATS only ever shrinks.',
      );
    }
  }
  process.exit(result.exitCode);
}

main().catch((err) => {
  console.error(`[ERROR in ${TOOL}]`, err instanceof Error ? err.message : err);
  process.exit(1);
});
