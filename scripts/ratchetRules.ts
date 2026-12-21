// WHY: a ratchet fails on what a change adds or touches and only warns about what is already there,
// so existing debt cannot grow and gets paid on the way past. Kept import-free (git runs in
// ratchetGit.ts) so the decisions are unit tested without a repository.

/**
 * WHY: the one folder both validators treat as the primitives themselves: the wrappers (Button,
 * TextInput, Select, ...) whose job is to emit the native element. `components/layout/` is not
 * exempt: Tabs, DataTable, CommandPanel and SlideoutPanel are widgets, and each exception they need
 * is written at its site (`<!-- native-control: reviewed - why -->`, `// effect: reviewed - why`)
 * rather than granted to a folder. Existing findings stay warnings, so the cost is paid on touch.
 */
export const PRIMITIVE_DIR = 'src/lib/components/elements/';

export function isPrimitivePath(path: string): boolean {
  return path.replace(/\\/g, '/').startsWith(PRIMITIVE_DIR);
}

// INVARIANT(ratchetRules.test.ts): a pure deletion (`+N,0`) marks lines N and N+1, so deleting an
// attribute inside an element touches that element. Single-line checks pass `touchDeletions = false`:
// deleting a line must not fail its untouched neighbours, or paying debt down would be punished.
export function parseChangedLines(diff: string, touchDeletions = true): Map<string, Set<number>> {
  const out = new Map<string, Set<number>>();
  let file: string | null = null;
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ ')) {
      file = line.startsWith('+++ b/') ? line.slice(6).replace(/\t.*$/, '') : null;
      if (file && !out.has(file)) out.set(file, new Set());
    } else if (file && line.startsWith('@@')) {
      const m = /\+(\d+)(?:,(\d+))?/.exec(line);
      if (!m) continue;
      const start = Number(m[1]);
      const count = m[2] === undefined ? 1 : Number(m[2]);
      const set = out.get(file);
      if (!set) continue;
      if (count === 0) {
        if (!touchDeletions) continue;
        if (start >= 1) set.add(start);
        set.add(start + 1);
      } else {
        for (let n = start; n < start + count; n++) set.add(n);
      }
    }
  }
  return out;
}

// WHY: `null` is an untracked file (every line new); `undefined` is a file the diff does not mention.
export function touchesLines(changed: ReadonlySet<number> | null | undefined, start: number, end: number): boolean {
  if (changed === null) return true;
  if (!changed) return false;
  for (let n = start; n <= end; n++) if (changed.has(n)) return true;
  return false;
}

export const BASE_ENV = 'RATCHET_CHECK_BASE';

export interface Base {
  sha: string;
  how: string;
}

export interface BaseLookups {
  commit(ref: string): string | null;
  mergeBase(a: string, b: string): string | null;
}

// INVARIANT(ratchetRules.test.ts): base order is RATCHET_CHECK_BASE (CI: the push's previous tip or
// the PR base; all zeros on a new branch is skipped), then the merge-base with the first main ref
// that exists, then HEAD~1. A stale local `main` must not override an `origin/main` equal to HEAD,
// so `main` is consulted only when `origin/main` does not exist.
export function resolveBase(lookups: BaseLookups, envBase: string | undefined): Base | null {
  const head = lookups.commit('HEAD');
  if (!head) return null;

  const env = envBase?.trim();
  const fromEnv = env && !/^0+$/.test(env) ? lookups.commit(env) : null;
  if (fromEnv) return { sha: fromEnv, how: BASE_ENV };

  const main = ['origin/main', 'main'].find((ref) => lookups.commit(ref));
  if (main) {
    const mb = lookups.mergeBase('HEAD', main);
    if (mb && mb !== head) return { sha: mb, how: `merge-base with ${main}` };
  }

  const parent = lookups.commit('HEAD~1');
  return parent ? { sha: parent, how: 'HEAD~1' } : null;
}

// WHY: with no base, CI fails so a gate that checks nothing cannot pass unnoticed; locally it warns.
export function noBaseOutcome(tool: string, ci: boolean): { exitCode: 0 | 1; message: string } {
  return ci
    ? { exitCode: 1, message: `${tool}: CI requires a base commit; check the checkout fetch-depth.` }
    : { exitCode: 0, message: `${tool}: no base commit found; ratcheting nothing.` };
}
