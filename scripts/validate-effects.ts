/**
 * WHY: walks src/, applies the ratchet and prints; the rules are effectRules.ts. A finding whose
 * `$effect(...)` touches a changed line fails, every other one warns; the base is the one
 * validate-native-controls.ts uses (ratchetRules.ts resolveBase). With no base, locally the run
 * passes and in CI it fails. `--strict` fails every finding. A reviewed effect that is shaped
 * otherwise carries `// effect: reviewed - <why it cannot cycle>` above it.
 */

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { analyseSource, extractEffects, findingsOnChangedLines, type EffectFinding } from './effectRules';
import { changedLines, resolveRatchetBase, ROOT } from './ratchetGit';
import { noBaseOutcome } from './ratchetRules';

const TOOL = 'validate-effects';
const SRC_DIR = resolve(ROOT, 'src');
const STRICT = process.argv.includes('--strict');

async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'generated' || entry.name === 'node_modules') continue;
      out.push(...(await walk(full)));
    } else if (entry.name.endsWith('.svelte') || (entry.name.endsWith('.svelte.ts') && !entry.name.endsWith('.test.svelte.ts'))) {
      out.push(full);
    }
  }
  return out;
}

async function main() {
  const base = resolveRatchetBase();
  const changed = base ? changedLines(base.sha) : null;
  if (base) console.log(`${TOOL}: base ${base.sha} (${base.how})`);

  const files = (await walk(SRC_DIR)).sort();
  const counts: Record<EffectFinding['kind'], number> = {
    'untracked-call': 0,
    'self-write': 0,
    'guard-flag': 0,
    'component-effect': 0,
    'route-params': 0,
  };
  let failing = 0;
  let warnings = 0;
  let effects = 0;

  for (const file of files) {
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    const source = await readFile(file, 'utf8');
    effects += extractEffects(source, rel).length;
    const findings = analyseSource(source, rel);
    const onChanged = new Set(findingsOnChangedLines(findings, changed?.get(rel)));
    for (const f of findings) {
      counts[f.kind]++;
      if (STRICT || onChanged.has(f)) {
        failing++;
        const why = onChanged.has(f) ? ' (on a changed line: fix it, or write `// effect: reviewed - <why it cannot cycle>` above it)' : '';
        console.log(`::error file=${rel},line=${f.line}::[${f.kind}] ${f.detail}${why}`);
      } else {
        warnings++;
        console.log(`::warning file=${rel},line=${f.line}::[${f.kind}] ${f.detail}`);
      }
    }
  }

  console.log(
    `${TOOL}: ${effects} effects in ${files.length} files - ` +
      `${counts['untracked-call']} untracked-call, ${counts['self-write']} self-write, ` +
      `${counts['guard-flag']} guard-flag, ${counts['component-effect']} component-effect, ` +
      `${counts['route-params']} route-params; ` +
      `${failing} on changed lines (failing), ${warnings} elsewhere (warnings)` +
      (STRICT ? ' [strict]' : ''),
  );

  if (!base) {
    const outcome = noBaseOutcome(TOOL, !!process.env.CI);
    console.log(outcome.message);
    if (outcome.exitCode) process.exit(outcome.exitCode);
  }
  if (failing > 0) {
    console.error(`${TOOL}: ${failing} blocking finding(s). Read scripts/effectRules.ts for the rules.`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`[ERROR in ${TOOL}]`, err instanceof Error ? err.message : err);
  process.exit(1);
});
