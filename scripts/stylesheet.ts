import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// WHY: the package's stylesheet is two files, tokens before elements, as an app loads them; the CSS
// rules read them as one sheet, so a token declared in one is known in the other.
export const STYLESHEETS = ['src/lib/styles/tokens.css', 'src/lib/styles/elements.css'] as const;

export interface Stylesheet {
  css: string;
  locate(line: number): { file: string; line: number };
  /** WHY: lifts per-file changed lines to lines of the joined sheet; null (an untracked file) stays null. */
  joinedLines(perFile: ReadonlyMap<string, Set<number> | null>): Set<number> | null | undefined;
}

export async function readStylesheet(root: string): Promise<Stylesheet> {
  const parts = await Promise.all(STYLESHEETS.map(async (file) => ({ file, text: await readFile(resolve(root, file), 'utf8') })));
  const starts: number[] = [];
  let offset = 0;
  for (const p of parts) {
    starts.push(offset);
    offset += p.text.split('\n').length;
  }
  return {
    css: parts.map((p) => p.text).join('\n'),
    locate(line) {
      let i = starts.length - 1;
      while (i > 0 && line <= starts[i]) i--;
      return { file: parts[i].file, line: line - starts[i] };
    },
    joinedLines(perFile) {
      const out = new Set<number>();
      let any = false;
      for (const [i, p] of parts.entries()) {
        if (!perFile.has(p.file)) continue;
        any = true;
        const lines = perFile.get(p.file);
        if (lines === null || lines === undefined) return null;
        for (const l of lines) out.add(starts[i] + l);
      }
      return any ? out : undefined;
    },
  };
}
