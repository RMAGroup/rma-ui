// WHY: the rules live in designRules.ts and the styling-conventions skill; this file reads the tree
// and prints. The stylesheet colour ratchet shares its base with validate-native-controls.ts
// (ratchetRules.ts); with no base it is skipped locally and fails in CI. `--detail` also prints one
// warning per existing stylesheet colour. A reviewed colour carries on the line above it:
//   <!-- design-colour: reviewed - <why> -->   (a // comment in code, a block comment in CSS)

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import {
  checkTree,
  COLOUR_MARKER_FORMAT,
  ratchetCssColours,
  TABLE_OWNER_FILES,
  TABLE_REPLACEMENT,
} from './designRules';
import { changedLines, resolveRatchetBase, ROOT } from './ratchetGit';
import { noBaseOutcome } from './ratchetRules';
import { readStylesheet } from './stylesheet';

const TOOL = 'validate-design-rules';
const SRC = resolve(ROOT, 'src');
const DETAIL = process.argv.includes('--detail');

async function sourceFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') out.push(...(await sourceFiles(full)));
    } else if (entry.name.endsWith('.svelte') || entry.name.endsWith('.ts')) {
      out.push(full);
    }
  }
  return out;
}

function colourMessage(f: { text: string; bareMarker?: boolean }, where: string): string {
  return f.bareMarker
    ? `[design-colour] the reviewed marker above ${f.text} has no reason - write ${COLOUR_MARKER_FORMAT}`
    : `[design-colour] colour ${f.text} ${where} - define it in the :root block of src/lib/styles/tokens.css and use var(--token) (styling-conventions rule 4); ` +
        `if no token can do it, write ${COLOUR_MARKER_FORMAT} on the line above`;
}

async function main() {
  const sources = new Map<string, string>();
  for (const abs of await sourceFiles(SRC)) {
    sources.set(relative(ROOT, abs).replace(/\\/g, '/'), await readFile(abs, 'utf8'));
  }
  const tree = checkTree(sources);

  for (const f of tree.styleTags) {
    console.log(
      `::error file=${f.path},line=${f.line}::[design-style-tag] <style> tag - no component carries CSS of its own; the rule goes in src/lib/styles/elements.css as a class and the markup uses the class (styling-conventions rule 2)`,
    );
  }
  for (const f of tree.tableTags) {
    console.log(
      `::error file=${f.path},line=${f.line}::[design-raw-table] raw ${f.text} - use ${TABLE_REPLACEMENT}; only ${TABLE_OWNER_FILES.map((p) => p.split('/').pop()).join(', ')} write table markup (styling-conventions rule 6)`,
    );
  }
  for (const f of tree.colours) console.log(`::error file=${f.path},line=${f.line}::${colourMessage(f, 'outside a token')}`);
  console.log(
    `${TOOL}: read ${tree.files} .svelte and .ts files: ${tree.styleTags.length} <style> tags, ${tree.tableTags.length} raw table tags, ` +
      `${tree.colours.length} colour values outside tokens (all hard failures, wherever the line is).`,
  );

  let cssFailing = 0;
  const sheet = await readStylesheet(ROOT);
  const css = sheet.css;
  const at = (line: number) => {
    const where = sheet.locate(line);
    return `file=${where.file},line=${where.line}`;
  };
  const base = resolveRatchetBase();
  if (!base) {
    const outcome = noBaseOutcome(TOOL, !!process.env.CI);
    console.log(outcome.message);
    if (outcome.exitCode) process.exit(outcome.exitCode);
  } else {
    console.log(`${TOOL}: base ${base.sha} (${base.how})`);
    const report = ratchetCssColours(css, sheet.joinedLines(changedLines(base.sha, false)));
    cssFailing = report.failing.length;
    for (const f of report.failing) {
      console.log(`::error ${at(f.line)}::${colourMessage(f, 'outside a :root token on a changed line')}`);
    }
    if (DETAIL) {
      for (const f of report.existing) {
        console.log(`::warning ${at(f.line)}::[design-colour] existing colour ${f.text} outside :root`);
      }
    }
    console.log(
      `${TOOL}: stylesheet: ${report.all.length} colour values outside :root, ${report.failing.length} on changed lines (failing), ` +
        `${report.existing.length} existing (warnings).${!DETAIL && report.existing.length > 0 ? ' Run with --detail to list them.' : ''}`,
    );
  }

  const failing = tree.failing + cssFailing;
  if (failing > 0) {
    console.error(
      `${TOOL}: ${failing} finding(s). Design decisions live in src/lib/styles tokens and classes and in Svelte components; ` +
        'see styling-conventions (rules 2, 4 and 6) and reviewing-code, "Markup Rules".',
    );
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`[ERROR in ${TOOL}]`, err instanceof Error ? err.message : err);
  process.exit(1);
});
