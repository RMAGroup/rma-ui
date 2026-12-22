/**
 * INVARIANT(validate-ui-copy.test.ts): pure, no filesystem or git. It checks only what a script can
 * check reliably (detail-kind, confirm-pair, button-title, banned-label, title-case); the reviewer
 * holds the rest of the skill `naming-actions-and-pages`. An element that must break a rule takes,
 * on the line directly above its opening tag (a bare marker is itself a finding):
 *   <!-- ui-copy: reviewed - <why this label cannot follow the rule> -->
 */

import { maskNonMarkup, maskStrings, tagEnd } from './nativeControlRules';

export const MARKER_FORMAT = '<!-- ui-copy: reviewed - <why this label cannot follow the rule> -->';

export type UiCopyRule =
  | 'detail-kind'
  | 'confirm-pair'
  | 'button-title'
  | 'banned-label'
  | 'title-case'
  | 'placeholder'
  | 'empty-option'
  | 'marker';

export interface UiCopyFinding {
  line: number;
  rule: UiCopyRule;
  detail: string;
}

export const CONFIRM_SLIDEOUTS: readonly string[] = ['RequestActionConfirmSlideout', 'DenyReasonSlideout'];
export const SLIDEOUT_TITLE_TAGS: readonly string[] = ['CommandPanel', ...CONFIRM_SLIDEOUTS];

export const SMALL_WORDS: ReadonlySet<string> = new Set([
  'a', 'an', 'and', 'as', 'at', 'by', 'for', 'from', 'in', 'of', 'on', 'or', 'the', 'to', 'with',
]);

// WHY: a phrasal verb's particle is part of the verb, so it is capitalised even when it is a small
// word: "Sign In", "Turn On".
export const PHRASAL_PARTICLES: Readonly<Record<string, readonly string[]>> = {
  sign: ['in', 'on'],
  log: ['in', 'on'],
  check: ['in'],
  opt: ['in'],
  turn: ['on'],
  switch: ['on'],
};

const BANNED_EXACT: readonly string[] = [
  'submit', 'resubmit', 'withdraw', 'approve',
  // WHY: a form button names the thing it saves ("Save Bank", "Saving Bank…"), and so does its progress text.
  'save', 'saving', 'creating', 'updating', 'adding',
];
const BANNED_PREFIX: readonly string[] = [];

const MARKER_OPEN = /^\s*<!--\s*ui-copy:\s*reviewed\b/;
const MARKER_WITH_REASON = /^\s*<!--\s*ui-copy:\s*reviewed\s*[-–—]\s*\S.*-->\s*$/;

function markerOn(line: string | undefined): 'reason' | 'bare' | null {
  if (line === undefined || !MARKER_OPEN.test(line)) return null;
  return MARKER_WITH_REASON.test(line) ? 'reason' : 'bare';
}

export function isCheckedPath(path: string): boolean {
  const p = path.replace(/\\/g, '/');
  return p.startsWith('src/') && p.endsWith('.svelte');
}

export function stripExpressions(text: string): string {
  let out = '';
  let depth = 0;
  for (const ch of text) {
    if (ch === '{') depth++;
    else if (ch === '}') depth = Math.max(0, depth - 1);
    else if (depth === 0) out += ch;
  }
  return out;
}

function cleanLabel(raw: string): string {
  return raw
    .replace(/&[a-z]+;|&#\d+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(?:…|\.{2,})$/, '')
    .trim();
}

// WHY: a word that does not start with a letter (a number, a symbol) is not judged.
export function titleCaseProblem(label: string): { word: string; wants: 'capital' | 'lowercase' } | null {
  const words = cleanLabel(label).split(' ').filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    const bare = words[i].replace(/^[("'“‘]+/, '').replace(/[,;:!?)"'”’.]+$/, '');
    if (!/^[A-Za-z]/.test(bare)) continue;
    // WHY: a hyphenated word is judged part by part ("Set-Password"); a small word after the hyphen
    // may stay lowercase ("Sign-in").
    const parts = bare.split('-').filter(Boolean);
    for (let k = 0; k < parts.length; k++) {
      const part = parts[k];
      if (!/^[A-Za-z]/.test(part)) continue;
      const lower = part.toLowerCase();
      const prev = k === 0 && i > 0 ? words[i - 1].replace(/^[("'“‘]+/, '').replace(/[,;:!?)"'”’.]+$/, '').toLowerCase() : '';
      const particle = prev !== '' && (PHRASAL_PARTICLES[prev] ?? []).includes(lower);
      if (particle) {
        if (!/^[A-Z]/.test(part)) return { word: part, wants: 'capital' };
        continue;
      }
      if (SMALL_WORDS.has(lower) && (i > 0 || k > 0)) {
        if (k === 0 && part !== lower) return { word: part, wants: 'lowercase' };
        continue;
      }
      if (!/^[A-Z]/.test(part)) return { word: part, wants: 'capital' };
    }
  }
  return null;
}

export function bannedLabel(raw: string): string | null {
  const label = cleanLabel(raw).toLowerCase();
  if (label === '') return null;
  if (BANNED_EXACT.includes(label)) return cleanLabel(raw);
  if (BANNED_PREFIX.some((p) => label.startsWith(p))) return cleanLabel(raw);
  return null;
}

interface Attr {
  // WHY: null when the attribute is an expression, shorthand or has no value.
  literal: string | null;
  present: boolean;
}

function readAttr(tag: string, name: string): Attr {
  const quoted = new RegExp(`(?:^|\\s)${name}\\s*=\\s*("([^"]*)"|'([^']*)')`).exec(tag);
  if (quoted) return { literal: quoted[2] ?? quoted[3] ?? '', present: true };
  const bare = new RegExp(`(?:^|\\s)${name}(?=[\\s=/>]|$)`).exec(stripExpressions(tag));
  const shorthand = new RegExp(`\\{\\s*${name}\\s*\\}`).test(tag);
  return { literal: null, present: !!bare || shorthand };
}

function buttonBody(source: string, masked: string, openEnd: number): string | null {
  const close = masked.indexOf('</Button', openEnd);
  return close < 0 ? null : source.slice(openEnd, close);
}

function withoutSnippets(body: string): string {
  return body.replace(/\{#snippet[^}]*\}[\s\S]*?\{\/snippet\}/g, ' ').replace(/<\/?[A-Za-z][^<>]*>/g, ' ');
}

function literalText(body: string): string {
  return stripExpressions(withoutSnippets(body)).replace(/\s+/g, ' ').trim();
}

function bracedLiterals(body: string): string[] {
  const out: string[] = [];
  for (const m of withoutSnippets(body).matchAll(/\{[^{}]*\}/g)) {
    for (const s of m[0].matchAll(/'([^'\\]*)'|"([^"\\]*)"/g)) out.push(s[1] ?? s[2] ?? '');
  }
  return out;
}

export function findUiCopyFindings(path: string, source: string): UiCopyFinding[] {
  if (!isCheckedPath(path)) return [];
  const masked = maskStrings(maskNonMarkup(source));
  const sourceLines = source.split('\n');
  const newlines: number[] = [];
  for (let i = masked.indexOf('\n'); i >= 0; i = masked.indexOf('\n', i + 1)) newlines.push(i);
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

  const findings: UiCopyFinding[] = [];
  const names = ['DetailHeader', 'Button', ...SLIDEOUT_TITLE_TAGS];
  const opener = new RegExp(`<(${names.join('|')})(?![\\w:.-])`, 'g');

  for (const m of masked.matchAll(opener)) {
    const tagName = m[1];
    const afterName = m.index + m[0].length;
    const opening = tagEnd(masked, afterName);
    const tag = source.slice(afterName, opening.end);
    const line = lineAt(m.index);
    const marker = markerOn(sourceLines[line - 2]);
    const report = (rule: UiCopyRule, detail: string) => {
      if (marker === 'reason') return;
      findings.push({ line, rule, detail });
    };
    if (marker === 'bare') findings.push({ line, rule: 'marker', detail: `the reviewed marker has no reason - write ${MARKER_FORMAT}` });

    if (tagName === 'DetailHeader') {
      const hasSpread = /\{\s*\.\.\./.test(tag);
      if (!readAttr(tag, 'kind').present && !hasSpread) {
        report('detail-kind', '<DetailHeader> has no kind: pass kind="Vendor Request" (and kindDetail) so the page says what kind of thing it is');
      }
      continue;
    }

    if (tagName === 'Button') {
      const body = opening.selfClosing ? null : buttonBody(source, masked, opening.end);
      const iconOnly = readAttr(tag, 'iconOnly').present;
      const text = body === null ? '' : literalText(body);
      // WHY: a glyph on its own (✕, ⚙) is an icon, and its hover text is what names it; visible text
      // has a letter or is an expression that is the whole label ({o.label}).
      const rest = body === null ? '' : withoutSnippets(body);
      const restLiteral = stripExpressions(rest).replace(/&[a-z]+;|&#x?[0-9a-f]+;/gi, ' ').replace(/\s+/g, ' ').trim();
      const hasVisibleText = !iconOnly && body !== null && (/[A-Za-z]/.test(restLiteral) || (restLiteral === '' && /\{[^}]/.test(rest)));
      const title = readAttr(tag, 'title');
      if (title.literal !== null && hasVisibleText) {
        report('button-title', `a labelled <Button> has a literal title="${title.literal}": the label says what it does, so drop the hover text (put the sentence in the slideout it opens)`);
      }
      if (iconOnly) continue;
      for (const candidate of [text, ...(body === null ? [] : bracedLiterals(body))]) {
        const banned = bannedLabel(candidate);
        if (banned) {
          report('banned-label', `Button label "${banned}" is a bare verb: name what it acts on (see the action lexicon in naming-actions-and-pages)`);
        }
      }
      const problem = text === '' ? null : titleCaseProblem(text);
      if (problem) {
        report('title-case', `Button label "${text}" is not Title Case: "${problem.word}" should ${problem.wants === 'capital' ? 'start with a capital' : 'be lowercase'}`);
      }
      continue;
    }

    const title = readAttr(tag, 'title');
    const confirm = readAttr(tag, 'confirmLabel');
    if (title.literal !== null) {
      const plain = stripExpressions(title.literal);
      const problem = titleCaseProblem(plain);
      if (problem) {
        report('title-case', `slideout title "${title.literal}" is not Title Case: "${problem.word}" should ${problem.wants === 'capital' ? 'start with a capital' : 'be lowercase'}`);
      }
    }
    const processing = readAttr(tag, 'confirmProcessingLabel');
    if (processing.literal !== null) {
      const banned = bannedLabel(processing.literal);
      if (banned) report('banned-label', `confirmProcessingLabel "${banned}" is a bare verb: name what is being done (see the action lexicon)`);
    }
    if (confirm.literal !== null) {
      const banned = bannedLabel(confirm.literal);
      if (banned) report('banned-label', `confirmLabel "${banned}" is a bare verb: it says what the title says (see the action lexicon)`);
      const problem = titleCaseProblem(confirm.literal);
      if (problem) {
        report('title-case', `confirmLabel "${confirm.literal}" is not Title Case: "${problem.word}" should ${problem.wants === 'capital' ? 'start with a capital' : 'be lowercase'}`);
      }
    }
    if (CONFIRM_SLIDEOUTS.includes(tagName) && title.literal !== null && confirm.literal !== null) {
      if (cleanLabel(title.literal) !== cleanLabel(confirm.literal)) {
        report('confirm-pair', `${tagName} title "${title.literal}" and confirmLabel "${confirm.literal}" differ: the title and the confirm button are one action and say the same words`);
      }
    }
  }
  return findings;
}

export function isCheckedScriptPath(path: string): boolean {
  const p = path.replace(/\\/g, '/');
  return p.startsWith('src/') && p.endsWith('.svelte.ts') && !p.endsWith('.test.svelte.ts');
}

const LABEL_DECLARATION =
  /^\s*(?:(?:public|private|protected|readonly|static)\s+)*(?:get\s+)?(\w*[Ll]abel)\b\s*(?:\(|=|:|<)|^\s*this\.(\w*[Ll]abel)\s*=(?!=)/;
const SCRIPT_MARKER = /^\s*\/\/\s*ui-copy:\s*reviewed\s*[-–—]\s*\S/;
// WHY: a longer member is reported, never read halfway; a label getter this long wants splitting.
const MAX_MEMBER_LINES = 200;

export function stripLineComment(line: string): string {
  let quote = '';
  for (let k = 0; k < line.length; k++) {
    const ch = line[k];
    if (quote) {
      if (ch === '\\') k++;
      else if (ch === quote) quote = '';
    } else if (ch === "'" || ch === '"' || ch === '`') quote = ch;
    else if (ch === '/' && line[k + 1] === '/') return line.slice(0, k);
  }
  return line;
}

// WHY: only members named `*Label` in a `.svelte.ts` are read; a literal compared with `===`, after
// `case` or in a `|` type union is not a label, and labels in a local const or a helper are left to
// the reviewer. A member that must keep the words takes on the line above:
//   // ui-copy: reviewed - <why>
export function findScriptLabelFindings(path: string, source: string): UiCopyFinding[] {
  if (!isCheckedScriptPath(path)) return [];
  const lines = source.split('\n');
  const findings: UiCopyFinding[] = [];
  for (let i = 0; i < lines.length; i++) {
    const decl = LABEL_DECLARATION.exec(lines[i]);
    if (!decl) continue;
    if (/^\s*(?:\/\/|\*|\/\*)/.test(lines[i])) continue;
    if (SCRIPT_MARKER.test(lines[i - 1] ?? '')) continue;
    let depth = 0;
    let span = '';
    let closed = false;
    for (let j = i; j < Math.min(lines.length, i + MAX_MEMBER_LINES); j++) {
      const code = stripLineComment(lines[j]);
      span += code + '\n';
      for (const ch of code.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, '')) {
        if (ch === '(' || ch === '{' || ch === '[') depth++;
        else if (ch === ')' || ch === '}' || ch === ']') depth--;
      }
      if (depth <= 0 && /[;}]\s*$/.test(code)) { closed = true; break; }
      if (depth <= 0 && j > i && !/[?:&|=,(]\s*$/.test(code)) { closed = true; break; }
    }
    if (!closed && depth > 0) {
      findings.push({
        line: i + 1,
        rule: 'banned-label',
        detail: `${decl[1] ?? decl[2]} is longer than ${MAX_MEMBER_LINES} lines or its brackets never close, so its labels were not read: split it`,
      });
    }
    // WHY: a template literal with a `${` is built, not a whole label; blanking it stops its backticks pairing up.
    span = span.replace(/`[^`]*\$\{[^`]*`/g, (t) => ' '.repeat(t.length));
    const re = /'([^'\\\n]*)'|"([^"\\\n]*)"|`([^`$\\]*)`/g;
    for (let m = re.exec(span); m; m = re.exec(span)) {
      const before = span.slice(0, m.index);
      const after = span.slice(m.index + m[0].length);
      if (/[=!]==?\s*$/.test(before) || /^\s*[=!]==?/.test(after)) continue;
      if (/\bcase\s*$/.test(before) || /^\s*\|(?!\|)/.test(after) || /(?:^|[^|])\|\s*$/.test(before)) continue;
      const banned = bannedLabel(m[1] ?? m[2] ?? m[3] ?? '');
      if (banned) {
        findings.push({
          line: i + 1,
          rule: 'banned-label',
          detail: `${decl[1] ?? decl[2]} returns the bare label "${banned}": name what it acts on ("Saving Bank…"). A label that must keep it takes // ui-copy: reviewed - <why> above the member`,
        });
      }
    }
  }
  return findings;
}

// WHY: building-forms § Placeholders: a placeholder vanishes on the first keystroke and reads like a
// value, so only a search box has one, and it names what is searched, never an instruction.
const INSTRUCTION_PLACEHOLDER = /^\s*(?:-{2}|(?:enter|choose|select|type|pick|please|add|search|filter)\b)/i;
const EMPTY_OPTION = /<option\s+value=""\s*>([^<]*)<\/option>/g;
const TEXT_INPUT_TAG = /<TextInput(?![\w:.-])/g;
// WHY: these wrappers take a placeholder only because vp-client's shared copy does; none is a search box.
const NEVER_SEARCH_TAG = /<(Textarea|NumberInput|EmailInput)(?![\w:.-])/g;
const PLACEHOLDER_ATTR = /\bplaceholder=(?:"([^"]*)"|\{([^}]*)\})/g;

function plainTagEnd(source: string, from: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = from; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === '`') quote = ch;
    else if (ch === '{') depth++;
    else if (ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === '>' && depth === 0) return i + 1;
  }
  return source.length;
}

const literalsIn = (expression: string): string[] => [...expression.matchAll(/'([^']*)'|"([^"]*)"|`([^`$]*)`/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? '');

export function findFormWordFindings(path: string, source: string): UiCopyFinding[] {
  if (!isCheckedPath(path)) return [];
  const lines = source.split('\n');
  const lineAt = (index: number) => source.slice(0, index).split('\n').length;
  const findings: UiCopyFinding[] = [];
  const report = (index: number, rule: UiCopyRule, detail: string) => {
    const line = lineAt(index);
    if (markerOn(lines[line - 2]) === 'reason') return;
    findings.push({ line, rule, detail });
  };

  for (const m of source.matchAll(TEXT_INPUT_TAG)) {
    const tag = source.slice(m.index, plainTagEnd(source, m.index + m[0].length));
    if (/\bplaceholder=/.test(tag) && !/\btype="search"/.test(tag)) {
      report(m.index, 'placeholder', 'a <TextInput> that is not a search box has a placeholder: name the field with FormField label, and put an example in its hint ("e.g. …"); a search box takes type="search"');
    }
  }
  for (const m of source.matchAll(NEVER_SEARCH_TAG)) {
    const tag = source.slice(m.index, plainTagEnd(source, m.index + m[0].length));
    if (/\bplaceholder=/.test(tag)) {
      report(m.index, 'placeholder', `a <${m[1]}> has a placeholder: name the field with FormField label, and put an example in its hint ("e.g. …")`);
    }
  }
  for (const m of source.matchAll(PLACEHOLDER_ATTR)) {
    for (const text of m[1] !== undefined ? [m[1]] : literalsIn(m[2] ?? '')) {
      if (INSTRUCTION_PLACEHOLDER.test(text)) {
        report(m.index, 'placeholder', `placeholder "${text}" is an instruction: a search box's placeholder names what it matches ("Code, customer or container")`);
      }
    }
  }
  for (const m of source.matchAll(EMPTY_OPTION)) {
    const text = m[1].trim();
    if (text !== 'Not set' && !/^All\b/.test(text)) {
      report(m.index, 'empty-option', `the empty choice reads "${text}": a form's empty choice reads "Not set", a filter's "All …"`);
    }
  }
  return findings;
}
