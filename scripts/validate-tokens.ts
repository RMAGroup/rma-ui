// WHY: the rules live in tokenRules.ts and the styling-conventions skill, § The token set; this file
// reads the tree and prints. Every finding is a hard failure: the stylesheet is clean, so there is no
// debt to ratchet.

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { readStylesheet, STYLESHEETS } from './stylesheet';
import { extractClassAttributes, repeatTokens } from './componentClassRules';
import {
  checkCodeReads,
  checkContrast,
  checkStylesheetReads,
  declaredTokens,
  describeResult,
  extractTokenSets,
  findTintedButtons,
  retiredClassesIn,
  unlistedButtonClasses,
  type ContrastResult,
} from './tokenRules';

const TOOL = 'validate-tokens';
const ROOT = resolve(import.meta.dir, '..');
const SRC = resolve(ROOT, 'src');
const GLOBAL_CSS = STYLESHEETS.join(' + ');
// WHY: verify-generated.ts owns the generated files.
const GENERATED_DIRS = ['src/lib/gql/', 'src/lib/auth/generated/', 'src/lib/generated/'];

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

function annotate(file: string, line: number, tag: string, message: string): void {
  console.log(`::error file=${file},line=${line}::[${tag}] ${message}`);
}

async function main() {
  const sheet = await readStylesheet(ROOT);
  const css = sheet.css;
  let failing = 0;
  const annotateSheet = (line: number, tag: string, message: string) => {
    const at = sheet.locate(line);
    annotate(at.file, at.line, tag, message);
  };

  const sets = extractTokenSets(css);
  const results: ContrastResult[] = [
    ...checkContrast(sets.light, 'light'),
    ...(sets.dark ? checkContrast(sets.dark, 'dark') : []),
  ];
  for (const r of results.filter((x) => !x.pass)) {
    annotate(STYLESHEETS[0], 1, 'token-contrast', `${describeResult(r)} - change a token in the :root block so the pair reaches its minimum (WCAG AA: 4.5:1 for text)`);
    failing++;
  }
  const waived = results.filter((r) => r.pass && r.pair.waiver);
  const tightest = [...results].filter((r) => r.ratio !== null).sort((a, b) => (a.ratio ?? 0) - (b.ratio ?? 0))[0];
  console.log(
    `${TOOL}: contrast: ${results.length} pairs in ${sets.dark ? 'the light and dark sets' : 'the light set (no dark set yet)'}, ` +
      `${results.filter((r) => !r.pass).length} under their minimum` +
      (tightest ? `; tightest ${describeResult(tightest)}` : '') +
      (waived.length > 0 ? `; ${waived.length} waived: ${waived.map((w) => `${w.pair.fg} on ${w.pair.bg} (${w.pair.waiver})`).join(' / ')}` : '') +
      '.',
  );

  const sheetReads = checkStylesheetReads(css);
  for (const f of sheetReads) annotateSheet(f.line, `token-${f.rule}`, f.message);
  failing += sheetReads.length;

  const declared = declaredTokens(css);
  const sources = new Map<string, string>();
  for (const abs of await sourceFiles(SRC)) {
    const rel = relative(ROOT, abs).replace(/\\/g, '/');
    if (GENERATED_DIRS.some((d) => rel.startsWith(d))) continue;
    sources.set(rel, await readFile(abs, 'utf8'));
  }
  let codeReads = 0;
  for (const [path, source] of sources) {
    for (const f of checkCodeReads(source, declared)) {
      annotate(path, f.line, `token-${f.rule}`, f.message);
      codeReads++;
    }
  }
  failing += codeReads;
  console.log(`${TOOL}: reads: ${sheetReads.length} in ${GLOBAL_CSS} and ${codeReads} in ${sources.size} .svelte and .ts files are a palette, retired or unknown token.`);

  const tinted = findTintedButtons(css);
  for (const f of tinted) annotateSheet(f.line, `token-${f.rule}`, f.message);
  failing += tinted.length;
  // WHY: the tinted-button rule knows a button by its class lists, so every class on a button must be listed.
  let unlisted = 0;
  let onButtons = 0;
  for (const [path, source] of sources) {
    if (!path.endsWith('.svelte')) continue;
    for (const attr of extractClassAttributes(source)) {
      if (attr.tag !== 'Button' && attr.tag !== 'button') continue;
      onButtons += attr.tokens.length;
      for (const cls of unlistedButtonClasses(attr.tokens)) {
        annotate(path, attr.line, 'token-button-class', `class "${cls}" is put on a button but is not named for one and is in none of BUTTON_LIKE_CLASSES (a button wherever it appears), BUTTON_SHARED_CLASSES (also written on things that are not buttons) or LIST_ROW_CLASSES (a list row that highlights with a tint), all in scripts/tokenRules.ts: list it, so a rule for it is read for a tint`);
        unlisted++;
      }
    }
  }
  failing += unlisted;
  console.log(`${TOOL}: buttons: ${tinted.length} button rules read a tint; ${unlisted} of ${onButtons} class uses on a <Button> or <button> are not known to the rule.`);

  let retired = 0;
  for (const [path, source] of sources) {
    if (!path.endsWith('.svelte')) continue;
    for (const cls of retiredClassesIn(repeatTokens(source))) {
      annotate(path, 1, 'token-retired-class', `class "${cls}" is a retired status look: show a status with StatusMark (src/lib/components/elements/StatusMark.svelte), plain coloured text with StatusText (.tone-*)`);
      retired++;
    }
  }
  failing += retired;
  console.log(`${TOOL}: markup: ${retired} retired status classes written.`);

  if (failing > 0) {
    console.error(
      `${TOOL}: ${failing} finding(s). Colours are palette names read only in :root and roles read everywhere else; a status is a StatusMark; ` +
        'see styling-conventions, "The token set".',
    );
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`[ERROR in ${TOOL}]`, err instanceof Error ? err.message : err);
  process.exit(1);
});
