// WHY: rejects comments that break "Code comments" in ../ship-workspace/AGENTS.md; commentRules.ts
// matches. Default: added lines plus the link of every tagged comment in the tree. --all adds every
// untagged block with a count per folder. Path arguments restrict both parts to those files.
// Added lines count since RATCHET_CHECK_BASE, else the merge-base with origin/main, else HEAD~1,
// plus untracked files whole. With no base nothing added is checked: locally exit 0, in CI exit 1,
// so a gate that checks nothing cannot pass unnoticed.

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { commentSyntax, findBadLinks, findBlockProblems, findForbidden, type CommentFinding, type LinkContext } from './commentRules';

const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const CHECKED = ['src', 'scripts'];
const SKIPPED = [/(^|\/)generated\//, /^src\/lib\/gql\//, /(^|\/)(fixtures|__fixtures__)\//, /(^|\/)\.tmp-qa\//];

function git(...args: string[]): string | null {
  try {
    return execFileSync('git', ['-c', 'core.quotePath=false', ...args], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 256 * 1024 * 1024 });
  } catch {
    return null;
  }
}

function resolveBase(): { sha: string; how: string } | null {
  const commit = (ref: string) => git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`)?.trim() || null;
  const head = commit('HEAD');
  if (!head) return null;

  const env = process.env.RATCHET_CHECK_BASE?.trim();
  const fromEnv = env && !/^0+$/.test(env) ? commit(env) : null;
  if (fromEnv) return { sha: fromEnv, how: 'RATCHET_CHECK_BASE' };
  // WHY: a push base that does not resolve (a force-push leaves the old tip unfetched) must fail in
  // CI, not fall back to a base that checks a different set of lines.
  if (env && !/^0+$/.test(env) && process.env.CI) {
    console.error(`validate-comments: RATCHET_CHECK_BASE ${env} does not resolve; fetch more history (fetch-depth) or the old tip.`);
    process.exit(1);
  }

  for (const remote of ['origin/main', 'main']) {
    if (!commit(remote)) continue;
    const mb = git('merge-base', 'HEAD', remote)?.trim();
    if (mb && mb !== head) return { sha: mb, how: `merge-base with ${remote}` };
  }
  const parent = commit('HEAD~1');
  return parent ? { sha: parent, how: 'HEAD~1' } : null;
}

// WHY: a null value means every line of the file counts as added (an untracked file).
function addedLines(base: string): Map<string, Set<number> | null> {
  const out = new Map<string, Set<number> | null>();
  const diff = git('diff', '-U0', '--no-color', '--no-ext-diff', base, '--', ...CHECKED) ?? '';
  let file: string | null = null;
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ ')) {
      file = line.startsWith('+++ b/') ? line.slice(6) : null;
      if (file && !out.has(file)) out.set(file, new Set());
    } else if (file && line.startsWith('@@')) {
      const m = /\+(\d+)(?:,(\d+))?/.exec(line);
      if (!m) continue;
      const start = Number(m[1]);
      const count = m[2] === undefined ? 1 : Number(m[2]);
      const set = out.get(file);
      if (set) for (let n = start; n < start + count; n++) set.add(n);
    }
  }
  for (const f of (git('ls-files', '--others', '--exclude-standard', '--', ...CHECKED) ?? '').split('\n')) {
    if (f) out.set(f, null);
  }
  return out;
}

function lines(output: string | null): string[] {
  return (output ?? '').split('\n').filter(Boolean);
}

function linkContext(): LinkContext {
  const deleted = new Set(lines(git('ls-files', '--deleted')));
  const files = lines(git('ls-files', '--cached', '--others', '--exclude-standard')).filter((f) => !deleted.has(f));
  const tracked = new Set(files);
  const trackedNames = new Set(files.map((f) => basename(f)));
  const inSrcOrScripts = files.filter((f) => CHECKED.some((d) => f.startsWith(`${d}/`)));
  const srcPaths = new Set(inSrcOrScripts);
  const srcNames = new Set(inSrcOrScripts.map((f) => basename(f)));
  const server = resolve(ROOT, '../ship-server');
  return {
    isSrcOrScriptsFile: (arg) => srcPaths.has(arg) || srcNames.has(arg),
    isTrackedFile: (arg) => tracked.has(arg) || trackedNames.has(arg),
    serverFileExists: (path) => (existsSync(server) ? existsSync(resolve(server, path)) : null),
  };
}

function folderOf(path: string): string {
  const dirs = path.split('/').slice(0, -1);
  return (dirs[0] === 'src' && dirs[1] === 'lib' ? dirs.slice(0, 3) : dirs.slice(0, 2)).join('/');
}

async function main() {
  const argv = process.argv.slice(2);
  const all = argv.includes('--all');
  const only = argv.filter((a) => !a.startsWith('--')).map((a) => relative(ROOT, resolve(a)));
  const inScope = (path: string) =>
    CHECKED.some((d) => path.startsWith(`${d}/`)) && !!commentSyntax(path) && !SKIPPED.some((re) => re.test(path));
  const wanted = (path: string) => inScope(path) && (only.length === 0 || only.includes(path));

  let bad = 0;
  const report = (path: string, f: CommentFinding) => {
    bad++;
    console.log(`::error file=${path},line=${f.line}::[comment-${f.kind}] ${f.text}`);
  };

  const base = resolveBase();
  let missingBase = false;
  const added = base ? addedLines(base.sha) : new Map<string, Set<number> | null>();
  if (base) console.log(`validate-comments: base ${base.sha} (${base.how})`);
  else {
    missingBase = true;
    console.log('validate-comments: no base commit found; checked no added lines.');
  }

  const sources = new Map<string, string>();
  const read = async (path: string) => {
    if (!sources.has(path)) sources.set(path, await readFile(resolve(ROOT, path), 'utf8').catch(() => ''));
    return sources.get(path)!;
  };

  let addedFiles = 0;
  for (const [path, changed] of added) {
    if (!wanted(path)) continue;
    const source = await read(path);
    if (!source) continue;
    addedFiles++;
    const found = [...findForbidden(path, source, changed ?? undefined), ...findBlockProblems(path, source, changed ?? undefined)];
    for (const f of found.sort((a, b) => a.line - b.line)) report(path, f);
  }

  const tree = lines(git('ls-files', '--cached', '--others', '--exclude-standard', '--', ...CHECKED)).filter(wanted);
  const ctx = linkContext();
  const untaggedByFolder = new Map<string, number>();
  let untagged = 0;
  const contents = await Promise.all(tree.map(async (path) => [path, await read(path)] as const));
  for (const [path, source] of contents) {
    for (const f of findBadLinks(path, source, ctx)) report(path, f);
    if (!all) continue;
    for (const f of findBlockProblems(path, source)) {
      if (f.kind !== 'untagged') continue;
      untagged++;
      untaggedByFolder.set(folderOf(path), (untaggedByFolder.get(folderOf(path)) ?? 0) + 1);
      console.log(`${path}:${f.line} [comment-untagged] ${f.text}`);
    }
  }

  if (all) {
    console.log(`\nvalidate-comments --all: ${untagged} untagged comment block(s) in ${tree.length} files.`);
    for (const [folder, n] of [...untaggedByFolder].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(5)}  ${folder}`);
  }
  console.log(`validate-comments: ${addedFiles} changed files, ${tree.length} files link-checked, ${bad} finding(s).`);

  if (missingBase && process.env.CI) {
    console.error('validate-comments: CI requires a base commit; check the checkout fetch-depth.');
    process.exit(1);
  }
  if (bad > 0 || untagged > 0) {
    console.error('validate-comments: see the "Code comments" section of ship-workspace/AGENTS.md.');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[ERROR in validate-comments]', err instanceof Error ? err.message : err);
  process.exit(1);
});
