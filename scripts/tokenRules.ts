// WHY: the colour system has two layers: palette tokens (named for what a colour is) read only inside
// a compound `:root` block, and roles (named for what it is for) read everywhere else, so a second
// colour scheme is one block that redefines the palette. The checks: contrast pairs in every token
// set, palette reads, retired and unknown reads, scoped colour overrides, retired status classes and
// tinted buttons. The rules are the styling-conventions skill, § The token set.

export const PALETTE_TOKENS: readonly string[] = [
  '--paper',
  '--ink',
  '--soft',
  '--quiet',
  '--stone',
  '--blue',
  '--lightBlue',
  '--jade',
  '--clay',
  '--honey',
];

// WHY: each retired name split into several roles, so no single replacement fits; failing it sends
// the reader to pick the role.
export const RETIRED_TOKENS: readonly string[] = [
  '--white',
  '--black',
  '--darkGray',
  '--mediumGray',
  '--lightGray',
  '--green',
  '--red',
  '--yellow',
  '--lightRed',
  '--infoBackground',
  '--info',
  '--level-1',
  '--level-2',
  '--radius-lg',
  '--font-size-sm',
  '--success-tint-bg',
  '--warning-tint-text',
  '--warning-tint-border',
];

export const RETIRED_CLASSES: readonly string[] = [
  'badge',
  'text-success',
  'text-error',
  'panel-chip-success',
  'panel-chip-warning',
  'vr-rail__glyph',
  'vr-rail__glyph--complete',
  'vr-rail__glyph--partial',
  'vr-rail__glyph--empty',
  'vr-rail__glyph--optional',
];

// WHY: `status-text` is the size of plain text; a colour on it is a tone (`tone-*`).
export const RETIRED_STATUS_TEXT_MODIFIERS: readonly string[] = ['success', 'warning', 'danger', 'info', 'default', 'muted'];

export interface CssRule {
  selector: string;
  body: string;
  line: number;
  bodyLine: number;
  atRule: string;
}

function blankComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
}

// WHY: it reads the shape of src/global.css, not all of CSS. An at-rule that holds declarations
// only (`@font-face`) is reported as a rule whose selector is the at-rule.
export function parseRules(css: string): CssRule[] {
  const src = blankComments(css);
  const out: CssRule[] = [];
  const lineOf = (index: number) => {
    let line = 1;
    for (let i = src.indexOf('\n'); i >= 0 && i < index; i = src.indexOf('\n', i + 1)) line++;
    return line;
  };
  const walk = (from: number, to: number, atRule: string) => {
    let i = from;
    while (i < to) {
      const open = src.indexOf('{', i);
      if (open < 0 || open >= to) return;
      const prelude = src.slice(i, open);
      let depth = 1;
      let j = open + 1;
      while (j < to && depth > 0) {
        const ch = src[j];
        if (ch === '{') depth++;
        else if (ch === '}') depth--;
        j++;
      }
      const inner = src.slice(open + 1, j - 1);
      const selector = prelude.trim();
      const firstNonSpace = i + (prelude.length - prelude.trimStart().length);
      if (selector.startsWith('@') && inner.includes('{')) {
        walk(open + 1, j - 1, selector);
      } else if (selector) {
        out.push({ selector, body: inner, line: lineOf(firstNonSpace), bodyLine: lineOf(open), atRule });
      }
      i = j;
    }
  };
  walk(0, src.length, '');
  return out;
}

export function isRootSelector(selector: string): boolean {
  return selector
    .split(',')
    .map((s) => s.trim())
    .every((s) => /^:root(?:\[[^\]]*\]|:not\([^)]*\)|\.[\w-]+)*$/.test(s));
}

export function parseCustomProperties(body: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);?/g)) out.set(m[1], m[2].trim());
  return out;
}

export function rootRuleScheme(rule: CssRule): 'light' | 'dark' {
  if (/prefers-color-scheme:\s*dark/.test(rule.atRule)) return 'dark';
  if (/\[data-theme=["']?dark["']?\]|\.dark\b/.test(rule.selector)) return 'dark';
  return 'light';
}

export type TokenSet = ReadonlyMap<string, string>;

// WHY: a dark block redefines only what differs, so the dark set is the light set with it laid over.
export function extractTokenSets(css: string): { light: TokenSet; dark: TokenSet | null } {
  const light = new Map<string, string>();
  const overlay = new Map<string, string>();
  let hasDark = false;
  for (const rule of parseRules(css)) {
    if (!isRootSelector(rule.selector)) continue;
    const decls = parseCustomProperties(rule.body);
    if (rootRuleScheme(rule) === 'dark') {
      hasDark = true;
      for (const [k, v] of decls) overlay.set(k, v);
    } else if (rule.atRule === '') {
      for (const [k, v] of decls) light.set(k, v);
    }
  }
  return { light, dark: hasDark ? new Map([...light, ...overlay]) : null };
}

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

export function resolveValue(value: string, tokens: TokenSet, depth = 0): string {
  if (depth > 12) return value;
  const m = /^var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)$/.exec(value.trim());
  if (!m) return value.trim();
  const next = tokens.get(m[1]) ?? m[2];
  return next === undefined ? value.trim() : resolveValue(next, tokens, depth + 1);
}

function clamp255(n: number): number {
  return Math.min(255, Math.max(0, n));
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const [r1, g1, b1] = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
  const m = l - c / 2;
  return [(r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255];
}

export function parseColour(value: string): Rgba | null {
  const v = value.trim().toLowerCase();
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(v);
  if (hex) {
    const h = hex[1].length <= 4 ? [...hex[1]].map((c) => c + c).join('') : hex[1];
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
    };
  }
  const fn = /^(rgba?|hsla?)\(\s*([^)]*)\)$/.exec(v);
  if (!fn) return null;
  const parts = fn[2].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const num = (s: string, pctScale: number) => (s.endsWith('%') ? (parseFloat(s) / 100) * pctScale : parseFloat(s));
  const alpha = parts[3] === undefined ? 1 : num(parts[3], 1);
  if (fn[1].startsWith('rgb')) {
    const [r, g, b] = [num(parts[0], 255), num(parts[1], 255), num(parts[2], 255)];
    if ([r, g, b, alpha].some(Number.isNaN)) return null;
    return { r: clamp255(r), g: clamp255(g), b: clamp255(b), a: alpha };
  }
  const [h, s, l] = [parseFloat(parts[0]), num(parts[1], 1), num(parts[2], 1)];
  if ([h, s, l, alpha].some(Number.isNaN)) return null;
  const [r, g, b] = hslToRgb(h, s, l);
  return { r: clamp255(r), g: clamp255(g), b: clamp255(b), a: alpha };
}

export function composite(top: Rgba, under: Rgba): Rgba {
  const a = top.a;
  return {
    r: top.r * a + under.r * (1 - a),
    g: top.g * a + under.g * (1 - a),
    b: top.b * a + under.b * (1 - a),
    a: 1,
  };
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(c: Rgba): number {
  return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
}

export function contrastRatio(a: Rgba, b: Rgba): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export type PairKind = 'text' | 'fill' | 'mark' | 'tint';

export interface ContrastPair {
  kind: PairKind;
  fg: string;
  bg: string;
  // WHY: a translucent `bg` (a tint) is laid over this token before the ratio is measured.
  base?: string;
  // WHY: a lower minimum than the kind's is allowed only with a `waiver` that says why.
  min?: number;
  waiver?: string;
}

// CONTRACT(Browser): WCAG AA asks 4.5:1 for text. A status mark needs 3.5:1 in light and 5.9:1 in a dark scheme.
export const TEXT_MIN = 4.5;
export const MARK_MIN = { light: 3.5, dark: 5.9 } as const;

const SURFACES = ['--cardBg', '--background'] as const;

const TINTS = [
  { bg: '--primary-tint-bg', colour: '--primary' },
  { bg: '--warning-tint-bg', colour: '--warning' },
  { bg: '--danger-tint-bg', colour: '--danger' },
] as const;

const MARKS = ['--mark-draft', '--mark-pending', '--mark-changes', '--mark-done', '--mark-off', '--mark-flag'] as const;

const MARK_SURFACES: ReadonlyArray<{ bg: string; base?: string }> = [
  { bg: '--cardBg' },
  { bg: '--background' },
  { bg: '--surface-subtle' },
  // WHY: a hovered table row carries the status word and its mark in a Status column.
  { bg: '--surface-highlight' },
  { bg: '--primary-tint-bg', base: '--cardBg' },
  // WHY: PossibleDuplicatesNotice draws a mark in a warning notice on the page ground.
  { bg: '--warning-tint-bg', base: '--background' },
];

const ENV_WAIVER =
  'The environment badge colours are shared with skd-client and stay as they are (VP-98 slice 1); white on this fill is below AA, as it was.';

// WHY: `--text-quiet` is for a white surface only (4.58 on white, 4.14 on the page), so it is paired
// with `--cardBg` alone. Disabled text is exempt from WCAG and not listed.
export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  ...(['--textColor', '--text-strong', '--text-muted', '--primary', '--danger', '--success', '--warning'] as const).flatMap((fg) =>
    SURFACES.map((bg): ContrastPair => ({ kind: 'text', fg, bg })),
  ),
  { kind: 'text', fg: '--text-quiet', bg: '--cardBg' },
  ...(['kind', 'tag', 'waiting', 'done', 'attention'] as const).map(
    (name): ContrastPair => ({ kind: 'text', fg: `--badge-${name}-text`, bg: `--badge-${name}-bg` }),
  ),
  { kind: 'text', fg: '--textColor', bg: '--surface-subtle' },
  { kind: 'text', fg: '--text-muted', bg: '--surface-subtle' },
  { kind: 'text', fg: '--textColor', bg: '--surface-inset' },
  { kind: 'text', fg: '--text-muted', bg: '--surface-inset' },
  // WHY: the note on the step a StepMap picture says the reader is at.
  { kind: 'text', fg: '--primary', bg: '--surface-inset' },
  { kind: 'text', fg: '--textColor', bg: '--surface-hover' },
  { kind: 'text', fg: '--text-muted', bg: '--surface-hover' },
  // WHY: the command palette's rows: hover (--surface-hover) and keyboard-selected (--nav-selected-bg).
  // Selected-row text is --textColor; a match is --primary on hover.
  { kind: 'text', fg: '--primary', bg: '--surface-hover' },
  { kind: 'tint', fg: '--textColor', bg: '--primary-tint-bg', base: '--surface-hover' },
  { kind: 'tint', fg: '--textColor', bg: '--primary-tint-bg', base: '--nav-selected-bg' },
  { kind: 'text', fg: '--text-muted', bg: '--cardBg' },
  { kind: 'text', fg: '--primary', bg: '--cardBg' },
  { kind: 'text', fg: '--danger', bg: '--cardBg' },
  // WHY: a hovered table row and the money band of bank details columns; a link is the one coloured
  // text a row carries.
  ...(['--textColor', '--text-muted', '--primary'] as const).flatMap((fg) =>
    (['--surface-highlight', '--surface-money'] as const).map((bg): ContrastPair => ({ kind: 'text', fg, bg })),
  ),
  { kind: 'text', fg: '--textColor', bg: '--nav-selected-bg' },
  { kind: 'text', fg: '--field-label-color', bg: '--cardBg' },
  { kind: 'text', fg: '--header-text', bg: '--header-bg' },
  { kind: 'text', fg: '--header-text-muted', bg: '--header-bg' },
  { kind: 'text', fg: '--textColor', bg: '--header-field-bg' },
  { kind: 'text', fg: '--text-quiet', bg: '--header-field-bg' },

  ...(['--primary', '--primary-hover', '--confirm', '--confirm-hover', '--fill-neutral', '--fill-quiet'] as const).map(
    (bg): ContrastPair => ({ kind: 'fill', fg: '--on-fill', bg }),
  ),
  { kind: 'fill', fg: '--on-fill-muted', bg: '--fill-neutral' },
  { kind: 'fill', fg: '--env-badge-text', bg: '--env-staging', min: 3, waiver: ENV_WAIVER },
  { kind: 'fill', fg: '--env-badge-text', bg: '--env-local' },

  ...MARKS.flatMap((fg) => MARK_SURFACES.map((s): ContrastPair => ({ kind: 'mark', fg, bg: s.bg, base: s.base }))),
  // WHY: a chart bar is a mark too, drawn on a panel.
  ...(['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-neutral'] as const).map(
    (fg): ContrastPair => ({ kind: 'mark', fg, bg: '--cardBg' }),
  ),

  ...TINTS.flatMap((t) =>
    ([ '--text-strong', '--text-muted'] as const).flatMap((fg) => SURFACES.map((base): ContrastPair => ({ kind: 'tint', fg, bg: t.bg, base }))),
  ),
  // WHY: honey is only ever on its tint inside a panel (the notice pill in a panel head); on the page
  // ground it is 4.15:1, so a warning notice there uses dark text.
  ...TINTS.flatMap((t) =>
    (t.colour === '--warning' ? (['--cardBg'] as const) : SURFACES).map((base): ContrastPair => ({ kind: 'tint', fg: t.colour, bg: t.bg, base })),
  ),
];

export interface ContrastResult {
  scheme: 'light' | 'dark';
  pair: ContrastPair;
  ratio: number | null;
  min: number;
  pass: boolean;
  problem?: string;
}

function colourOf(name: string, tokens: TokenSet): Rgba | null {
  const raw = tokens.get(name);
  return raw === undefined ? null : parseColour(resolveValue(raw, tokens));
}

export function checkContrast(
  tokens: TokenSet,
  scheme: 'light' | 'dark',
  pairs: readonly ContrastPair[] = CONTRAST_PAIRS,
): ContrastResult[] {
  return pairs.map((pair): ContrastResult => {
    const min = pair.min ?? (pair.kind === 'mark' ? MARK_MIN[scheme] : TEXT_MIN);
    const fg = colourOf(pair.fg, tokens);
    let bg = colourOf(pair.bg, tokens);
    const problem = !fg ? `${pair.fg} is not a colour in the ${scheme} set` : !bg ? `${pair.bg} is not a colour in the ${scheme} set` : undefined;
    if (problem || !fg || !bg) return { scheme, pair, ratio: null, min, pass: false, problem };
    if (bg.a < 1) {
      const base = pair.base ? colourOf(pair.base, tokens) : null;
      if (!base) return { scheme, pair, ratio: null, min, pass: false, problem: `${pair.bg} is translucent and ${pair.base ?? 'no base'} is not a colour` };
      bg = composite(bg, base);
    }
    const seen = fg.a < 1 ? composite(fg, bg) : fg;
    const ratio = contrastRatio(seen, bg);
    return { scheme, pair, ratio, min, pass: ratio >= min };
  });
}

export function describeResult(r: ContrastResult): string {
  const on = r.pair.base ? `${r.pair.bg} over ${r.pair.base}` : r.pair.bg;
  const head = `${r.pair.fg} on ${on} [${r.scheme}]`;
  return r.ratio === null ? `${head}: ${r.problem}` : `${head}: ${r.ratio.toFixed(2)}:1 (min ${r.min})`;
}

export interface TokenRead {
  line: number;
  name: string;
  hasFallback: boolean;
}

// WHY: the caller blanks comments first, so a commented-out `var()` is not a read.
export function findTokenReads(text: string): TokenRead[] {
  const out: TokenRead[] = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    for (const m of lines[i].matchAll(/var\(\s*(--[\w-]+)\s*(,)?/g)) out.push({ line: i + 1, name: m[1], hasFallback: m[2] === ',' });
  }
  return out;
}

export interface TokenFinding {
  line: number;
  rule: 'palette-read' | 'retired-token' | 'unknown-token' | 'scoped-token-colour' | 'tinted-button' | 'retired-class';
  name: string;
  message: string;
}

// WHY: newlines are kept so findings report the right line.
export function blankAllComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|(?<![:"'`])\/\/[^\n]*/g, (m) => m.replace(/[^\n]/g, ' '));
}

// WHY: only rule bodies declare; a selector such as `.card--clickable:hover` does not declare `--clickable`.
export function declaredTokens(css: string): Set<string> {
  const out = new Set<string>();
  for (const rule of parseRules(css)) for (const name of parseCustomProperties(rule.body).keys()) out.add(name);
  return out;
}

function isColourToken(name: string, tokens: TokenSet): boolean {
  const value = tokens.get(name);
  return value !== undefined && parseColour(resolveValue(value, tokens)) !== null;
}

export function checkStylesheetReads(css: string): TokenFinding[] {
  const declared = declaredTokens(css);
  const { light } = extractTokenSets(css);
  const out: TokenFinding[] = [];
  for (const rule of parseRules(css)) {
    const inRoot = isRootSelector(rule.selector);
    for (const read of findTokenReads(rule.body)) {
      // WHY: read.line counts from the body, which starts on the line of the opening brace.
      const line = rule.bodyLine + read.line - 1;
      out.push(...classifyRead(read.name, read.hasFallback, inRoot, declared, line, 'stylesheet'));
    }
    if (inRoot) continue;
    for (const m of rule.body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);?/g)) {
      if (!isColourToken(m[1], light)) continue;
      const line = rule.bodyLine + rule.body.slice(0, m.index).split('\n').length - 1;
      out.push({
        line,
        rule: 'scoped-token-colour',
        name: m[1],
        message: `${rule.selector.trim()} sets the colour token ${m[1]}: a colour scheme is one :root block that redefines it, never a scoped override (add a role and read it)`,
      });
    }
  }
  return out;
}

function classifyRead(
  name: string,
  hasFallback: boolean,
  inRoot: boolean,
  declared: ReadonlySet<string>,
  line: number,
  where: 'stylesheet' | 'code',
): TokenFinding[] {
  if (PALETTE_TOKENS.includes(name) && !inRoot) {
    return [
      {
        line,
        rule: 'palette-read',
        name,
        message: `var(${name}) is a palette name: read a role instead (${where === 'code' ? 'a role token' : 'e.g. --text-muted, --primary, --cardBg'}), or add one in the :root block`,
      },
    ];
  }
  if (RETIRED_TOKENS.includes(name)) {
    return [{ line, rule: 'retired-token', name, message: `var(${name}) was retired in VP-98 slice 1: read the role that replaced it` }];
  }
  if (!hasFallback && !declared.has(name)) {
    return [{ line, rule: 'unknown-token', name, message: `var(${name}) is declared nowhere in src/lib/styles, so it resolves to nothing` }];
  }
  return [];
}

export function checkCodeReads(source: string, declared: ReadonlySet<string>): TokenFinding[] {
  const out: TokenFinding[] = [];
  for (const read of findTokenReads(blankAllComments(source))) out.push(...classifyRead(read.name, read.hasFallback, false, declared, read.line, 'code'));
  return out;
}

const TINT_TOKEN = /^--[\w-]*-tint-bg$/;
// WHY: a tint built on the spot is a status colour mixed with `transparent`, `white` or a surface
// token. One level of nested parentheses is read.
const COLOUR_MIX_TINT =
  /color-mix\((?:[^()]|\([^()]*\))*?var\(\s*--(?:primary|warning|danger|success)\b[^()]*\)(?:[^()]|\([^()]*\))*?(?:transparent|white|var\(\s*--(?:cardBg|background)\b)/;
// INVARIANT(validate-tokens.ts): every class written on a `<Button>` or `<button>` that is not named
// for a button is in this list, BUTTON_SHARED_CLASSES or LIST_ROW_CLASSES; each run rescans src/ and
// fails an unlisted one. A listed class also covers its BEM modifiers (`tab` covers `.tab--group-end`).
export const BUTTON_LIKE_CLASSES: readonly string[] = [
  'activity-metric',
  'chip-remove',
  'combobox-clear',
  'detail-header__more',
  'dialog-close',
  'dt-sort',
  'file-picker__clear',
  'filter-bar__reset',
  'md-add',
  'page-action',
  'metric--clickable', // WHY: the clickable Metric is a button; a bare `.metric` is not
  'panel-close',
  'panel-view-toggle',
  'panel-download',
  'provider-choice',
  'role-badge-toggle',
  'segmented-control__option',
  'selector-trigger',
  'record-overview__fold',
  'step-map__step',
  'tab',
  'tabs-toggle',
  'text-input-clear',
  'vr-rail__item',
];

// WHY: these are written on buttons and on things that are not (`a.active`, `input.small`), so a rule
// for one says nothing about a button: known to the class scan, not read by the tinted-button rule.
export const BUTTON_SHARED_CLASSES: readonly string[] = ['active', 'signing-in', 'small', 'metric', 'avatar', 'dashboard-figure'];

// WHY: these list rows are buttons whose tint is a row highlight, not a button fill.
export const LIST_ROW_CLASSES: readonly string[] = [
  'selector-option',
  'combobox-option',
  'search-dropdown__row',
  'bar-list__row',
  'column-chart__column',
  'pop-out-choice',
  'step-map__step--selected', // WHY: the picked one only, so a tint on any other step is still reported
];

// WHY: taken out of a selector before it is read, so what is left of it (`button`, `.tab`) still counts.
const LIST_ROW_CLASS = new RegExp(`\\.(?:${LIST_ROW_CLASSES.join('|')})(?![\\w-])`, 'g');

const NAMED_FOR_A_BUTTON = /(?:btn|button)/i;

const BUTTON_SELECTOR = new RegExp(
  `(^|[\\s,>+~(])button\\b|\\.[\\w-]*(?:btn|button)[\\w-]*|\\.(?:${BUTTON_LIKE_CLASSES.join('|')})(?:--[\\w-]+)?(?![\\w-])`,
  'i',
);

// WHY: only the last compound is styled, so `.tab .md-count` is not a button rule, and `:not(...)` is
// dropped so `.tab:not(.active):hover` still is.
export function styledCompound(selector: string): string {
  let s = selector.trim();
  for (let prev = ''; prev !== s; ) {
    prev = s;
    s = s.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '');
  }
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (depth === 0 && /[\s>+~]/.test(ch)) start = i + 1;
  }
  return s.slice(start);
}

export function unlistedButtonClasses(classes: Iterable<string>): string[] {
  const known = new Set([...BUTTON_LIKE_CLASSES, ...BUTTON_SHARED_CLASSES, ...LIST_ROW_CLASSES]);
  const out = new Set<string>();
  for (const c of classes) {
    if (NAMED_FOR_A_BUTTON.test(c) || known.has(c) || known.has(c.split('--')[0])) continue;
    out.add(c);
  }
  return [...out].sort();
}

export function tintTokens(tokens: TokenSet): Set<string> {
  const out = new Set<string>([...tokens.keys()].filter((n) => TINT_TOKEN.test(n)));
  for (const [name, value] of tokens) if (COLOUR_MIX_TINT.test(value)) out.add(name);
  for (let changed = true; changed; ) {
    changed = false;
    for (const [name, value] of tokens) {
      if (out.has(name)) continue;
      if ([...value.matchAll(/var\(\s*(--[\w-]+)/g)].some((m) => out.has(m[1]))) {
        out.add(name);
        changed = true;
      }
    }
  }
  return out;
}

export function findTintedButtons(css: string): TokenFinding[] {
  const out: TokenFinding[] = [];
  const tints = tintTokens(extractTokenSets(css).light);
  for (const rule of parseRules(css)) {
    if (isRootSelector(rule.selector)) continue;
    const readsTint = findTokenReads(rule.body).some((r) => tints.has(r.name) || TINT_TOKEN.test(r.name)) || COLOUR_MIX_TINT.test(rule.body);
    if (!readsTint) continue;
    const buttons = rule.selector.split(',').filter((s) => BUTTON_SELECTOR.test(styledCompound(s).replace(LIST_ROW_CLASS, '')));
    if (buttons.length === 0) continue;
    out.push({
      line: rule.line,
      rule: 'tinted-button',
      name: buttons[0].trim(),
      message: `${buttons[0].trim()} reads a tint: a button never has a tinted resting fill or a tinted hover (tints are for notices and badges). Red is only the final confirm (button.danger); a destructive trigger is neutral until hover (button.danger-trigger)`,
    });
  }
  return out;
}

export function retiredClassesIn(tokens: ReadonlySet<string>): string[] {
  const found = RETIRED_CLASSES.filter((c) => tokens.has(c));
  if (tokens.has('status-text')) {
    for (const m of RETIRED_STATUS_TEXT_MODIFIERS) if (tokens.has(m)) found.push(`status-text ${m}`);
  }
  return found;
}
