import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE_ENV, parseChangedLines, resolveBase, type Base } from './ratchetRules';

export const ROOT = resolve(fileURLToPath(import.meta.url), '../..');

function git(...args: string[]): string | null {
  try {
    return execFileSync('git', args, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 256 * 1024 * 1024,
    });
  } catch {
    return null;
  }
}

export function resolveRatchetBase(): Base | null {
  return resolveBase(
    {
      commit: (ref) => git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`)?.trim() || null,
      mergeBase: (a, b) => git('merge-base', a, b)?.trim() || null,
    },
    process.env[BASE_ENV],
  );
}

// WHY: a null entry means every line changed (an untracked file); paths are relative to ROOT.
export function changedLines(base: string, touchDeletions = true): Map<string, Set<number> | null> {
  // WHY: diff.mnemonicPrefix, diff.noprefix or core.quotepath in a developer's git config would
  // change the `+++` header the parser reads, and a file with an unreadable header is skipped silently.
  const diff =
    git(
      '-c',
      'core.quotepath=off',
      'diff',
      '-U0',
      '-M',
      '--no-color',
      '--no-ext-diff',
      '--no-textconv',
      '--src-prefix=a/',
      '--dst-prefix=b/',
      base,
      '--',
      'src',
    ) ?? '';
  const out = new Map<string, Set<number> | null>(parseChangedLines(diff, touchDeletions));
  for (const f of (git('-c', 'core.quotepath=off', 'ls-files', '--others', '--exclude-standard', '--', 'src') ?? '').split('\n')) {
    if (f) out.set(f, null);
  }
  return out;
}
