import { REVIEWED_MARKER } from './effectRules';

// WHY: this file only matches; validate-comments.ts decides which lines and files to check. The
// rules themselves are the "Code comments" section of ../ship-workspace/AGENTS.md.

export type CommentFinding = {
  line: number;
  kind: 'ticket' | 'date' | 'history' | 'untagged' | 'too-long' | 'link';
  text: string;
};

const PATTERNS: Array<[CommentFinding['kind'], RegExp]> = [
  ['ticket', /\b(?:VP|SHP|SKD|PLA)-\d+/],
  ['date', /\b\d{4}-\d{2}-\d{2}\b/],
  // WHY: the lookbehind keeps `Date.now` and other `.now` member names out of the history words.
  ['history', /(?<!\.)\b(?:used to|previously|no longer|now|before this change)\b/i],
];

export const MAX_BLOCK_LINES = 10;

// WHY: the same systems as ship-client's and ship-server's comment checks, so a tag moved between the
// package and an app keeps passing.
export const CONTRACT_SYSTEMS = [
  'Logistics', 'Autoline', 'Keycloak', 'Entra', 'Azure', 'EF', 'HotChocolate', 'SqlServer', 'AspNet', 'Docker', 'GraphQL',
  'Browser', 'Svelte', 'SvelteKit', 'URQL', 'SvRouter', 'OIDC', 'Vite', 'Bun', 'Sentry',
];

// WHY: each regex is a marker another validator in scripts/ reads; the comment that carries it
// cannot also open with a tag, so the check lets it through.
const EXEMPT = [
  /^(?:eslint-|@ts-expect-error|@ts-ignore|@ts-nocheck|svelte-ignore|prettier-ignore|@vite-ignore)/,
  /^<reference\b/,
  /^(?:button-size|design-colour|mutation-button|native-control|permissions-map):/,
  /^effect:\s*reviewed/,
  /^ui-copy:\s*reviewed\s*[-–—]\s*\S/,
];

export type Tag = 'WHY' | 'INVARIANT' | 'MUST-MATCH' | 'CONTRACT';
export type ParsedTag = { tag: Tag; arg: string };

export function parseTag(firstText: string): ParsedTag | null {
  if (/^WHY:(?:\s|$)/.test(firstText)) return { tag: 'WHY', arg: '' };
  const m = /^(INVARIANT|MUST-MATCH|CONTRACT)\(([^()]*)\):(?:\s|$)/.exec(firstText);
  return m ? { tag: m[1] as Tag, arg: m[2].trim() } : null;
}

export function isExemptDirective(firstText: string): boolean {
  return EXEMPT.some((re) => re.test(firstText));
}

// MUST-MATCH(validate-button-sizes.ts): the markers the other validators read, by their keyword.
const VALIDATOR_MARKER = /\b(?:button-size|design-colour|mutation-button|native-control|permissions-map):/;

// WHY: these validators read a marker on any line of the block above their target, so one marker
// line exempts the whole block from the tag.
function carriesMarker(text: string): boolean {
  return VALIDATOR_MARKER.test(text) || REVIEWED_MARKER.test('//' + text);
}

export type CommentBlock = { startLine: number; endLine: number; firstText: string; texts: string[] };

export function isExemptBlock(b: CommentBlock): boolean {
  return isExemptDirective(b.firstText) || b.texts.some(carriesMarker);
}

export function commentSyntax(path: string): 'script' | 'markup' | 'css' | null {
  if (/\.(ts|js|mjs|cjs)$/.test(path)) return 'script';
  if (/\.(svelte|html)$/.test(path)) return 'markup';
  if (/\.css$/.test(path)) return 'css';
  return null;
}

// WHY: a `//` or block-comment opener inside a string or template literal (state carries across
// lines), or in a URL (`https://`), is not a comment. Markup files switch syntax by region:
// `<script>` is scanned as script and `<style>` as CSS; in the markup between them `//` counts only
// at the start of a line, because prose can contain it, while `<!-- -->` always counts.
export function extractComments(source: string, syntax: 'script' | 'markup' | 'css'): Map<number, string> {
  return scanComments(source, syntax).texts;
}

// WHY: a `/` after one of these opens a regex literal; after an identifier, `)` or `]` it divides.
const REGEX_PRECEDERS = new Set(['(', ',', '=', '[', ':', '!', '&', '|', '?', '{', '}', ';', '+', '-', '*', '%', '<', '>', '^', '~']);

function startsRegex(lastSig: string | null, before: string): boolean {
  if (lastSig === null || REGEX_PRECEDERS.has(lastSig)) return true;
  return /\b(?:return|typeof|case|throw|yield|await|of|in)$/.test(before.trimEnd());
}

// WHY: returns the index after the closing `/` of a regex literal starting at `start`, skipping
// escapes and `[...]` classes; -1 when the line ends first, which means it was a division.
function regexEnd(raw: string, start: number): number {
  let inClass = false;
  for (let j = start + 1; j < raw.length; j++) {
    const c = raw[j];
    if (c === '\\') j++;
    else if (c === '[') inClass = true;
    else if (c === ']') inClass = false;
    else if (c === '/' && !inClass) return j + 1;
  }
  return -1;
}

type RawBlock = { type: 'line' | 'block'; trailing: boolean; startLine: number; endLine: number; texts: string[] };

export function scanComments(
  source: string,
  syntax: 'script' | 'markup' | 'css',
): { texts: Map<number, string>; ranges: Map<number, Array<[number, number]>>; blocks: RawBlock[] } {
  const out = new Map<number, string>();
  const ranges = new Map<number, Array<[number, number]>>();
  const blocks: RawBlock[] = [];
  let current: RawBlock | null = null;
  const add = (line: number, text: string, from: number, to: number) => {
    out.set(line, (out.get(line) ?? '') + ' ' + text);
    ranges.set(line, [...(ranges.get(line) ?? []), [from, to]]);
    if (current) {
      current.texts.push(text);
      current.endLine = line;
    }
  };
  const open = (type: RawBlock['type'], line: number, trailing: boolean) => {
    current = { type, trailing, startLine: line, endLine: line, texts: [] };
    blocks.push(current);
  };
  let region: 'script' | 'markup' | 'css' = syntax;
  let block: '*/' | '-->' | null = null;
  let quote: string | null = null;
  // WHY: the last non-space code character decides whether a `/` opens a regex literal or divides.
  let lastSig: string | null = null;

  source.split('\n').forEach((raw, idx) => {
    const lineNo = idx + 1;
    let i = 0;
    if (quote !== '`') quote = null;
    while (i < raw.length) {
      if (block) {
        const end = raw.indexOf(block, i);
        if (end === -1) {
          add(lineNo, raw.slice(i), i, raw.length);
          return;
        }
        add(lineNo, raw.slice(i, end), i, end);
        i = end + block.length;
        block = null;
        continue;
      }
      const ch = raw[i];
      if (region === 'script' && quote) {
        if (ch === '\\') i++;
        else if (ch === quote) quote = null;
        i++;
        lastSig = '"';
        continue;
      }
      if (syntax === 'markup' && region === 'markup') {
        const open = /^<(script|style)\b[^>]*>/i.exec(raw.slice(i));
        if (open) {
          region = open[1].toLowerCase() === 'script' ? 'script' : 'css';
          i += open[0].length;
          continue;
        }
      }
      if (syntax === 'markup' && region !== 'markup' && /^<\/(script|style)\s*>/i.test(raw.slice(i))) {
        region = 'markup';
        i += 2;
        continue;
      }
      if (region === 'script' && (ch === '"' || ch === "'" || ch === '`')) {
        quote = ch;
        i++;
        lastSig = '"';
        continue;
      }
      if (raw.startsWith('/*', i) && region !== 'markup') {
        open('block', lineNo, raw.slice(0, i).trim() !== '');
        block = '*/';
        i += 2;
        continue;
      }
      if (region === 'markup' && raw.startsWith('<!--', i)) {
        open('block', lineNo, raw.slice(0, i).trim() !== '');
        block = '-->';
        i += 4;
        continue;
      }
      if (region !== 'css' && raw.startsWith('//', i) && raw[i - 1] !== ':') {
        const atLineStart = raw.slice(0, i).trim() === '';
        if (region === 'script' || atLineStart) {
          const prev: RawBlock | null = blocks[blocks.length - 1] ?? null;
          const continues = !!prev && prev.type === 'line' && !prev.trailing && atLineStart && prev.endLine === lineNo - 1;
          if (continues) current = prev;
          else open('line', lineNo, !atLineStart);
          add(lineNo, raw.slice(i + 2), i + 2, raw.length);
          return;
        }
      }
      if (region === 'script' && ch === '/' && startsRegex(lastSig, raw.slice(0, i))) {
        const end = regexEnd(raw, i);
        if (end !== -1) {
          i = end;
          lastSig = ')';
          continue;
        }
      }
      if (ch.trim() !== '') lastSig = ch;
      i++;
    }
  });
  return { texts: out, ranges, blocks };
}

export function findForbidden(path: string, source: string, lines?: Set<number>): CommentFinding[] {
  const syntax = commentSyntax(path);
  if (!syntax) return [];
  const findings: CommentFinding[] = [];
  // WHY: a date in a test is fixture input, not history; tickets and history wording still apply.
  const isTest = /\.test\.[jt]s$/.test(path);
  for (const [line, text] of extractComments(source, syntax)) {
    if (lines && !lines.has(line)) continue;
    for (const [kind, pattern] of PATTERNS) {
      if (kind === 'date' && isTest) continue;
      if (pattern.test(text)) findings.push({ line, kind, text: text.trim() });
    }
  }
  return findings.sort((a, b) => a.line - b.line);
}

export function commentBlocks(path: string, source: string): CommentBlock[] {
  const syntax = commentSyntax(path);
  if (!syntax) return [];
  const out: CommentBlock[] = [];
  for (const b of scanComments(source, syntax).blocks) {
    const texts = b.texts.map((t) => t.replace(/^[\s*/]+/, '').trim()).filter((t) => t !== '');
    out.push({ startLine: b.startLine, endLine: b.endLine, firstText: texts[0] ?? '', texts });
  }
  return out;
}

export function findBlockProblems(path: string, source: string, lines?: Set<number>): CommentFinding[] {
  const findings: CommentFinding[] = [];
  for (const b of commentBlocks(path, source)) {
    if (lines) {
      let touched = false;
      for (let n = b.startLine; n <= b.endLine && !touched; n++) touched = lines.has(n);
      if (!touched) continue;
    }
    if (!parseTag(b.firstText) && !isExemptBlock(b)) {
      findings.push({ line: b.startLine, kind: 'untagged', text: b.firstText || '(empty comment)' });
    }
    const length = b.endLine - b.startLine + 1;
    if (length > MAX_BLOCK_LINES) {
      findings.push({ line: b.startLine, kind: 'too-long', text: `${length} lines; the limit is ${MAX_BLOCK_LINES}` });
    }
  }
  return findings;
}

export type LinkContext = {
  isSrcOrScriptsFile: (arg: string) => boolean;
  isTrackedFile: (arg: string) => boolean;
  // WHY: null means the sibling server repo is not checked out (CI), so the link is skipped silently.
  serverFileExists: (path: string) => boolean | null;
};

export function checkTagLink(tag: ParsedTag, ctx: LinkContext): string | null {
  const { arg } = tag;
  switch (tag.tag) {
    case 'WHY':
      return null;
    case 'INVARIANT':
      if (arg === '' || ctx.isSrcOrScriptsFile(arg)) return null;
      return `INVARIANT(${arg}): no file named ${arg} under src/ or scripts/`;
    case 'MUST-MATCH': {
      if (arg === '') return 'MUST-MATCH() needs a file';
      if (arg.startsWith('ship-server:')) {
        const found = ctx.serverFileExists(arg.slice('ship-server:'.length));
        return found === false ? `MUST-MATCH(${arg}): no such file in ship-server` : null;
      }
      return ctx.isTrackedFile(arg) ? null : `MUST-MATCH(${arg}): no file with that path or name in the repo`;
    }
    case 'CONTRACT':
      return CONTRACT_SYSTEMS.includes(arg) ? null : `CONTRACT(${arg}): not on the list (${CONTRACT_SYSTEMS.join(', ')})`;
  }
}

export function findBadLinks(path: string, source: string, ctx: LinkContext): CommentFinding[] {
  const findings: CommentFinding[] = [];
  for (const b of commentBlocks(path, source)) {
    const tag = parseTag(b.firstText);
    if (!tag) continue;
    const problem = checkTagLink(tag, ctx);
    if (problem) findings.push({ line: b.startLine, kind: 'link', text: problem });
  }
  return findings;
}
