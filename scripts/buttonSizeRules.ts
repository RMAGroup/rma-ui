// INVARIANT(buttonSizeRules.test.ts): a full-size <Button> (no size, "medium", "large") or a
// <Link class="btn-..."> without small/xtra-small belongs only on a form surface. Exempt: footer
// snippets, *Form*.svelte / *Slideout.svelte, primitives, type="link", an expression size, a
// spread, or a reasoned marker on the line above:
//   <!-- button-size: full - <why this is a dedicated form control> -->
//   <!-- button-size: own-class - <which class sizes this shell control> -->
// Rule: styling-conventions, "Compact page chrome".

import { maskNonMarkup, maskStrings, tagEnd } from './nativeControlRules';
import { isPrimitivePath, touchesLines } from './ratchetRules';

export const MARKER_FORMAT =
  '<!-- button-size: full - <why this is a dedicated form control> --> (or `own-class` for a shell control sized by its own class)';

const MARKER_OPEN = /^\s*<!--\s*button-size:\s*(?:full|own-class)\b/;
const MARKER_WITH_REASON = /^\s*<!--\s*button-size:\s*(?:full|own-class)\s*[-–—]\s*\S.*-->\s*$/;

function markerOn(line: string | undefined): 'reason' | 'bare' | null {
  if (line === undefined || !MARKER_OPEN.test(line)) return null;
  return MARKER_WITH_REASON.test(line) ? 'reason' : 'bare';
}

function markerAbove(lines: readonly string[], line: number): 'reason' | 'bare' | null {
  return markerOn(lines[line - 2]);
}

// WHY: the capital after "Form" keeps FormattedDate.svelte and similar names checked.
const FORM_SURFACE_FILE = /(?:Form(?:[A-Z][A-Za-z]*)?|Slideout)\.svelte$/;

export function isCheckedPath(path: string): boolean {
  const p = path.replace(/\\/g, '/');
  return p.startsWith('src/') && p.endsWith('.svelte') && !isPrimitivePath(p) && !FORM_SURFACE_FILE.test(p);
}

export interface SizeFinding {
  line: number;
  endLine: number;
  tag: 'Button' | 'Link';
  bareMarker: boolean;
}

function footerRanges(code: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  const tokens = [...code.matchAll(/\{#snippet\s+(\w+)|\{\/snippet\}/g)];
  const stack: Array<{ footer: boolean; start: number }> = [];
  for (const t of tokens) {
    if (t[0] !== '{/snippet}') {
      stack.push({ footer: t[1] === 'footerActions' || t[1] === 'footer', start: t.index });
    } else {
      const open = stack.pop();
      if (open?.footer) ranges.push([open.start, t.index]);
    }
  }
  return ranges;
}

const attr = (name: string) => new RegExp(`(?:^|\\s)${name}\\s*=\\s*("[^"]*"|\\{[^}]*\\})`);

function isFull(tag: string, source: string): boolean {
  // WHY: `source` is the unmasked tag text, because maskStrings blanks the values read here.
  if (/\{\s*\.\.\./.test(source) || /\{\s*size\s*\}/.test(source)) return false;
  if (tag === 'Button' && /(?:^|\s)type\s*=\s*"link"/.test(source)) return false;
  const m = attr('size').exec(source);
  if (!m) return true;
  const v = m[1];
  if (v.startsWith('{')) return /^\{\s*['"`](?:medium|large)['"`]\s*\}$/.test(v);
  return /^"(?:medium|large)"$/.test(v);
}

function linkIsButtonLike(source: string): boolean {
  const m = /(?:^|\s)class\s*=\s*"([^"]*)"/.exec(source);
  if (!m) return false;
  const classes = m[1].split(/\s+/);
  return classes.some((c) => c.startsWith('btn-')) && !classes.some((c) => c === 'small' || c === 'xtra-small');
}

export function extractSizeSites(source: string): Array<SizeFinding & { marker: 'reason' | 'bare' | null }> {
  const code = maskStrings(maskNonMarkup(source));
  const sourceLines = source.split('\n');
  const newlines: number[] = [];
  for (let i = code.indexOf('\n'); i >= 0; i = code.indexOf('\n', i + 1)) newlines.push(i);
  const lineAt = (index: number) => {
    let lo = 0;
    let hi = newlines.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (newlines[mid] < index) lo = mid + 1;
      else hi = mid;
    }
    return lo + 1;
  };
  const footers = footerRanges(code);
  const out: Array<SizeFinding & { marker: 'reason' | 'bare' | null }> = [];

  for (const m of code.matchAll(/<(Button|Link)(?![\w:.-])/g)) {
    const tag = m[1] as 'Button' | 'Link';
    const afterName = m.index + m[0].length;
    const opening = tagEnd(code, afterName);
    const original = source.slice(afterName, opening.end);
    if (footers.some(([s, e]) => m.index > s && m.index < e)) continue;
    const full = tag === 'Button' ? isFull('Button', original) : linkIsButtonLike(original);
    if (!full) continue;
    const line = lineAt(m.index);
    out.push({
      line,
      endLine: lineAt(Math.max(m.index, opening.end - 1)),
      tag,
      bareMarker: false,
      marker: markerAbove(sourceLines, line),
    });
  }
  return out;
}

// WHY: a null `changed` checks every line; otherwise a site counts when its tag or marker line changed.
export function findOversizedButtons(path: string, source: string, changed?: ReadonlySet<number> | null): SizeFinding[] {
  if (!isCheckedPath(path)) return [];
  const findings: SizeFinding[] = [];
  for (const s of extractSizeSites(source)) {
    if (s.marker === 'reason') continue;
    if (changed && !touchesLines(changed, s.marker ? s.line - 1 : s.line, s.endLine)) continue;
    findings.push({ line: s.line, endLine: s.endLine, tag: s.tag, bareMarker: s.marker === 'bare' });
  }
  return findings;
}

export function countOversizedButtons(path: string, source: string): number {
  return findOversizedButtons(path, source).length;
}
