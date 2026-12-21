// WHY: a ratchet (see ratchetRules.ts for the base): full-size buttons outside a form surface on
// lines a change adds or touches fail; existing ones are counted, never grown. The rule, its
// exceptions and the reviewed marker are in buttonSizeRules.ts; styling-conventions,
// "Compact page chrome".

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { findOversizedButtons, isCheckedPath, MARKER_FORMAT } from './buttonSizeRules';
import { changedLines, resolveRatchetBase, ROOT } from './ratchetGit';
import { noBaseOutcome } from './ratchetRules';

const TOOL = 'validate-button-sizes';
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
  let existing = 0;
  for (const abs of await svelteFiles(SRC)) {
    const rel = relative(ROOT, abs).replace(/\\/g, '/');
    if (!isCheckedPath(rel)) continue;
    const found = findOversizedButtons(rel, await readFile(abs, 'utf8'));
    existing += found.length;
    if (process.env.BUTTON_SIZES_LIST) for (const f of found) console.log(`${rel}:${f.line} <${f.tag}>`);
  }
  console.log(
    `${TOOL}: ${existing} full-size <Button> / btn-* <Link> outside a form surface in src/ (existing debt, not a failure; ` +
      'BUTTON_SIZES_LIST=1 lists them).',
  );

  const base = resolveRatchetBase();
  if (!base) {
    const outcome = noBaseOutcome(TOOL, !!process.env.CI);
    console.log(outcome.message);
    if (outcome.exitCode) process.exit(outcome.exitCode);
    return;
  }
  console.log(`${TOOL}: base ${base.sha} (${base.how})`);

  let files = 0;
  let bad = 0;
  for (const [path, lines] of changedLines(base.sha)) {
    if (!isCheckedPath(path)) continue;
    let source: string;
    try {
      source = await readFile(resolve(ROOT, path), 'utf8');
    } catch {
      continue;
    }
    files++;
    for (const f of findOversizedButtons(path, source, lines)) {
      bad++;
      const what = f.bareMarker
        ? `[button-size] the reviewed marker above this <${f.tag}> has no reason - write ${MARKER_FORMAT}`
        : `[button-size] <${f.tag}> is full size in page chrome - add size="small" (or "xtra-small"` +
          `${f.tag === 'Link' ? ', as the class' : ''}); a dedicated form control takes ${MARKER_FORMAT}`;
      console.log(`::error file=${path},line=${f.line}::${what}`);
    }
  }
  console.log(`${TOOL}: ${files} changed .svelte files against ${base.how} (${base.sha.slice(0, 8)}), ${bad} finding(s).`);
  if (bad > 0) {
    console.error(`${TOOL}: styling-conventions, "Compact page chrome": full-size buttons only on dedicated forms.`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`[ERROR in ${TOOL}]`, err instanceof Error ? err.message : err);
  process.exit(1);
});
