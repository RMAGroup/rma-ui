/**
 * INVARIANT(nativeControlRules.test.ts): pure, no filesystem or git. Every raw native control in a
 * `.svelte` file outside the wrappers fails: no ratchet and no escape marker. The one exception is
 * `<option>`, the documented children contract of `<Select>`. It cannot see HTML built in `<script>`
 * or `<svelte:element this="button">`; review catches those. The rule: skill `building-forms`.
 */

import { isPrimitivePath } from './ratchetRules';

export type NativeControlTag = 'button' | 'a' | 'input' | 'select' | 'textarea' | 'option' | 'table';

export const NATIVE_CONTROL_TAGS: readonly NativeControlTag[] = ['button', 'a', 'input', 'select', 'textarea', 'option', 'table'];

export const REPLACEMENT: Record<NativeControlTag, string> = {
  button: '<Button> (type="primary" for the form\'s single main action, default for Cancel/Back)',
  a: '<Link> (or WebsiteLink / ContactLink for an outside address)',
  input: 'TextInput / NumberInput / DateInput / Checkbox / Switch',
  select: 'Selector or Combobox (Select only for a short fixed list)',
  textarea: 'Textarea',
  option: 'a child of <Select> (an <option> is only allowed inside <Select>)',
  table: '<DataTable>',
};

export interface NativeControl {
  tag: NativeControlTag;
  line: number;
  endLine: number;
  sanctioned: boolean;
}

export interface NativeControlFinding {
  tag: NativeControlTag;
  line: number;
  endLine: number;
}

export interface NativeControlCounts {
  counts: Record<NativeControlTag, number>;
  total: number;
  sanctionedOptions: number;
}

const DATA_TABLE_FILE = /^src\/lib\/components\/layout\/DataTable[A-Za-z]*\.svelte$/;

export function isCheckedPath(path: string): boolean {
  const p = path.replace(/\\/g, '/');
  return p.startsWith('src/') && p.endsWith('.svelte') && !isPrimitivePath(p) && !DATA_TABLE_FILE.test(p);
}

export function maskNonMarkup(source: string): string {
  return source.replace(/<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script\s*>|<style\b[\s\S]*?<\/style\s*>/gi, (m) =>
    m.replace(/[^\n]/g, ' '),
  );
}

type Range = [from: number, to: number];

// WHY: prose between tags is never touched, so an apostrophe in `don't` cannot open a string; a
// quote opens a string only after `=` in a tag, and a `'`/`"` string ends at its line end. Anything
// it cannot close is left as it was, so a malformed spot never blanks the rest of the file. Run it
// after maskNonMarkup.
export function maskStrings(code: string): string {
  const n = code.length;
  const out = code.split('');
  const apply = (ranges: Range[]) => {
    for (const [from, to] of ranges) for (let k = from; k < to; k++) if (out[k] !== '\n') out[k] = ' ';
  };
  const REGEX_AFTER = new Set('(,=:[!&|?{;+-*%<>~^');

  const stringEnd = (open: number, spanLines: boolean): number => {
    const quote = code[open];
    for (let k = open + 1; k < n; k++) {
      const ch = code[k];
      if (ch === '\n' && !spanLines) return -1;
      if (ch === '\\') k++;
      else if (ch === quote) return k + 1;
    }
    return -1;
  };
  const regexEnd = (open: number): number => {
    let inClass = false;
    for (let k = open + 1; k < n; k++) {
      const ch = code[k];
      if (ch === '\n') return -1;
      if (ch === '\\') k++;
      else if (ch === '[') inClass = true;
      else if (ch === ']') inClass = false;
      else if (ch === '/' && !inClass) return k + 1;
    }
    return -1;
  };

  const expression = (open: number, ranges: Range[]): number => {
    let depth = 0;
    let prev = '';
    for (let k = open; k < n; k++) {
      const ch = code[k];
      if (/\s/.test(ch)) continue;
      const next = code[k + 1];
      if (ch === '/' && next === '/') {
        const nl = code.indexOf('\n', k);
        const stop = nl < 0 ? n : nl;
        ranges.push([k, stop]);
        k = stop - 1;
        continue;
      }
      if (ch === '/' && next === '*') {
        const close = code.indexOf('*/', k + 2);
        if (close >= 0) {
          ranges.push([k, close + 2]);
          k = close + 1;
          continue;
        }
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        const end = stringEnd(k, ch === '`');
        if (end > 0) {
          ranges.push([k + 1, end - 1]);
          k = end - 1;
        }
        prev = ch;
        continue;
      }
      // WHY: `{/if}` closes a block; it is not a regex.
      const blockClose = prev === '{' && k === open + 1;
      if (ch === '/' && !blockClose && REGEX_AFTER.has(prev)) {
        const end = regexEnd(k);
        if (end > 0) {
          ranges.push([k + 1, end - 1]);
          k = end - 1;
          prev = ')';
          continue;
        }
      }
      if (ch === '{') depth++;
      else if (ch === '}' && --depth === 0) return k + 1;
      prev = ch;
    }
    return -1;
  };

  const openingTag = (from: number, ranges: Range[]): number => {
    let k = from;
    while (k < n) {
      const ch = code[k];
      if (ch === '>') return k + 1;
      if (ch === '{') {
        const end = expression(k, ranges);
        k = end > 0 ? end : k + 1;
        continue;
      }
      if (ch !== '=') {
        k++;
        continue;
      }
      k++;
      while (k < n && /\s/.test(code[k])) k++;
      const quote = code[k];
      if (quote === '"' || quote === "'") {
        // WHY: a quoted value is text with {expressions}, which may use the same quote.
        let j = k + 1;
        let closed = false;
        while (j < n) {
          if (code[j] === quote) {
            closed = true;
            break;
          }
          if (code[j] === '{') {
            const end = expression(j, []);
            if (end > 0) {
              j = end;
              continue;
            }
          }
          j++;
        }
        if (closed) {
          ranges.push([k + 1, j]);
          k = j + 1;
        } else k++;
      } else if (quote !== '{') {
        // WHY: an unquoted value runs to whitespace or `>`; a quote inside it is just a character.
        while (k < n && !/[\s>]/.test(code[k])) k++;
      }
    }
    return -1;
  };

  let i = 0;
  while (i < n) {
    const ranges: Range[] = [];
    let end = -1;
    if (code[i] === '{') end = expression(i, ranges);
    else if (code[i] === '<' && /[A-Za-z]/.test(code[i + 1] ?? '')) end = openingTag(i + 1, ranges);
    if (end > 0) {
      apply(ranges);
      i = end;
    } else i++;
  }
  return out.join('');
}

// WHY: run on masked code, where quoted values and expression strings are already blank, so only
// `{...}` nesting matters: a `>` inside `onclick={() => x}` does not close the tag.
export function tagEnd(code: string, from: number): { end: number; selfClosing: boolean } {
  let depth = 0;
  for (let i = from; i < code.length; i++) {
    const ch = code[i];
    if (ch === '{') depth++;
    else if (ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === '>' && depth === 0) return { end: i + 1, selfClosing: code[i - 1] === '/' };
  }
  return { end: code.length, selfClosing: false };
}

export function extractNativeControls(source: string): NativeControl[] {
  const code = maskStrings(maskNonMarkup(source));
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

  const found: Array<NativeControl & { index: number }> = [];
  const snippets: Array<{ name: string; start: number; end: number }> = [];
  const open: Array<{ name: string; start: number }> = [];
  const renderedInSelect = new Set<string>();
  let selectDepth = 0;

  const tokens =
    /<(\/?)(Select|button|a|input|select|textarea|option|table)(?![\w:.-])|\{#snippet\s+([A-Za-z_$][\w$]*)|\{\/snippet\}|\{@render\s+([A-Za-z_$][\w$]*)/g;
  for (const m of code.matchAll(tokens)) {
    if (m[3]) {
      open.push({ name: m[3], start: m.index });
      continue;
    }
    if (m[0] === '{/snippet}') {
      const s = open.pop();
      if (s) snippets.push({ name: s.name, start: s.start, end: m.index });
      continue;
    }
    if (m[4]) {
      if (selectDepth > 0) renderedInSelect.add(m[4]);
      continue;
    }

    const closing = m[1] === '/';
    const name = m[2];
    const afterName = m.index + m[0].length;
    if (name === 'Select') {
      if (closing) selectDepth = Math.max(0, selectDepth - 1);
      else if (!tagEnd(code, afterName).selfClosing) selectDepth++;
      continue;
    }
    if (closing) continue;

    const tag = name as NativeControlTag;
    const opening = tagEnd(code, afterName);
    let end = opening.end;
    if (!opening.selfClosing && tag !== 'input') {
      const closeAt = code.indexOf(`</${tag}`, opening.end);
      if (closeAt >= 0) {
        const gt = code.indexOf('>', closeAt);
        end = gt >= 0 ? gt + 1 : code.length;
      }
    }
    const line = lineAt(m.index);
    found.push({
      tag,
      line,
      endLine: lineAt(Math.max(m.index, end - 1)),
      sanctioned: tag === 'option' && selectDepth > 0,
      index: m.index,
    });
  }

  // WHY: an <option> in a {#snippet} that is {@render}ed inside a <Select> is that Select's child too.
  const selectSnippets = snippets.filter((s) => renderedInSelect.has(s.name));
  return found.map(({ index, ...control }) => ({
    ...control,
    sanctioned: control.sanctioned || (control.tag === 'option' && selectSnippets.some((s) => index > s.start && index < s.end)),
  }));
}

export function findNativeControls(path: string, source: string): NativeControlFinding[] {
  if (!isCheckedPath(path)) return [];
  return extractNativeControls(source)
    .filter((c) => !c.sanctioned)
    .map((c) => ({ tag: c.tag, line: c.line, endLine: c.endLine }));
}

export function countNativeControls(path: string, source: string): NativeControlCounts {
  const counts = Object.fromEntries(NATIVE_CONTROL_TAGS.map((t) => [t, 0])) as Record<NativeControlTag, number>;
  let sanctionedOptions = 0;
  if (isCheckedPath(path)) {
    for (const c of extractNativeControls(source)) {
      if (c.sanctioned) sanctionedOptions++;
      else counts[c.tag]++;
    }
  }
  return { counts, total: NATIVE_CONTROL_TAGS.reduce((n, t) => n + counts[t], 0), sanctionedOptions };
}
