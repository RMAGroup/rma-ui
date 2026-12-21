// WHY: three hard rules in .svelte and .ts files under src/: no `<style>` tag, no table markup outside
// TABLE_OWNER_FILES (every table is a DataTable), no colour value outside a `:root` token. In
// src/global.css a colour outside a token goes through the ratchet: it fails on a changed line and
// warns elsewhere. A reviewed colour carries, on the line directly above it:
//   <!-- design-colour: reviewed - <why no token can do this> -->   (or the same words as // or /* */)
// The rules and their exclusions are the styling-conventions skill; each exclusion is pinned in
// designRules.test.ts.

import { blank, blankJsComments } from './jsComments';
import { maskNonMarkup, maskStrings } from './nativeControlRules';
import { touchesLines } from './ratchetRules';

export interface DesignFinding {
  line: number;
  text: string;
}

const norm = (path: string) => path.replace(/\\/g, '/');

function lineAt(source: string, index: number): number {
  let line = 1;
  for (let i = source.indexOf('\n'); i >= 0 && i < index; i = source.indexOf('\n', i + 1)) line++;
  return line;
}

export function isStyleCheckedPath(path: string): boolean {
  const p = norm(path);
  return p.startsWith('src/') && p.endsWith('.svelte');
}

function maskCommentsAndScripts(source: string): string {
  return source.replace(/<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script\s*>/gi, (m) => m.replace(/[^\n]/g, ' '));
}

export function findStyleTags(source: string): DesignFinding[] {
  // WHY: strings are blanked too, so `title="<style>"` is text, not a tag.
  const code = maskStrings(maskCommentsAndScripts(source));
  const out: DesignFinding[] = [];
  for (const m of code.matchAll(/<style(?=[\s>/])/gi)) out.push({ line: lineAt(code, m.index), text: '<style>' });
  return out;
}

export const TABLE_TAGS = ['table', 'thead', 'tbody', 'tr', 'th', 'td'] as const;
export type TableTag = (typeof TABLE_TAGS)[number];

// WHY: listed one by one, never a directory, so a new file cannot write table markup unnoticed.
export const TABLE_OWNER_FILES: readonly string[] = [
  'src/lib/components/layout/DataTable.svelte',
  'src/lib/components/layout/DataTableHeader.svelte',
  'src/lib/components/layout/DataTableCell.svelte',
];

export const TABLE_REPLACEMENT = 'DataTable (src/lib/components/layout/DataTable.svelte)';

export function isTableCheckedPath(path: string): boolean {
  const p = norm(path);
  return p.startsWith('src/') && p.endsWith('.svelte') && !TABLE_OWNER_FILES.includes(p);
}

export function findTableTags(source: string): Array<DesignFinding & { tag: TableTag }> {
  const code = maskStrings(maskNonMarkup(source));
  const out: Array<DesignFinding & { tag: TableTag }> = [];
  for (const m of code.matchAll(/<(table|thead|tbody|tr|th|td)(?=[\s>/])/g)) {
    out.push({ line: lineAt(code, m.index), text: `<${m[1]}>`, tag: m[1] as TableTag });
  }
  return out;
}

// WHY: verify-generated.ts owns the generated files, so this rule does not read them.
const GENERATED_DIRS = ['src/lib/gql/', 'src/lib/auth/generated/', 'src/lib/generated/'];

export function isColourCheckedPath(path: string): boolean {
  const p = norm(path);
  return p.startsWith('src/') && (p.endsWith('.svelte') || p.endsWith('.ts')) && !GENERATED_DIRS.some((d) => p.startsWith(d));
}


// WHY: `<style>` blocks are blanked here because they are the style rule's finding, not this one's.
function blankSvelteComments(source: string): string {
  return source.replace(
    /<!--[\s\S]*?-->|<style\b[\s\S]*?<\/style\s*>|(<script\b[^>]*>)([\s\S]*?)(<\/script\s*>)/gi,
    (m, open?: string, body?: string, close?: string) =>
      open === undefined ? m.replace(/[^\n]/g, ' ') : `${open}${blankJsComments(body ?? '')}${close}`,
  );
}

export type ColourKind = 'hex' | 'function' | 'keyword';

export interface ColourFinding extends DesignFinding {
  kind: ColourKind;
  bareMarker?: boolean;
}

// WHY: a `#` glued to what comes before or after it (`&#169;`, `/page#fade`, `#fade-in`) is not a colour.
const HEX = /(?<![\w&/?.#}-])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g;
// WHY: a colour function counts only when its first argument is a number or a template hole;
// `rgb(var(--x) / 5%)` is built from a token.
const FUNCTION =
  /(?<![\w-])(?:(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*(?:[-+.\d]|\$\{)|color\(\s*(?:srgb(?:-linear)?|display-p3|a98-rgb|prophoto-rgb|rec2020|xyz(?:-d50|-d65)?)\b)/gi;
// WHY: the attribute must be followed by `=`, `:`, `===` or `!==`; a bare word is not enough, so
// `data-id`, `userId` and `fade to #ff0000` are still read as colours.
const NAMES_AN_ELEMENT =
  /(?:url\(|(?<![\w-])(?:href|xlink:href|id|for|hash)\s*(?:===?|!==?|[=:])|(?<![\w-])(?:querySelector(?:All)?|closest|matches|getElementById)\s*\()\s*["'`{]*\s*$/i;
const COLOUR_CONTEXT =
  /(?<![\w-])(?:fill|stroke|stop-color|flood-color|color|background(?:-color)?|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|box-shadow|style)\s*[=:]\s*["'`{]?[^"'`;{}]*$/i;

// WHY: `#6264` is a record number in code; a repeated digit (`#000`, `#333333`) is a colour.
function isRecordNumber(hex: string): boolean {
  const digits = hex.slice(1);
  return /^\d+$/.test(digits) && !/^(\d)\1*$/.test(digits);
}

// WHY: a stylesheet has no record numbers, so with `css` every hex and colour keyword counts; in code
// `'red'` is as often a status name as a colour, and a digits-only hex needs a colour property before it.
function coloursIn(text: string, base: number, whole: string, css: boolean): ColourFinding[] {
  const out: ColourFinding[] = [];
  const line = (index: number) => lineAt(whole, base + index);
  for (const m of text.matchAll(HEX)) {
    const before = text.slice(Math.max(0, m.index - 60), m.index);
    if (NAMES_AN_ELEMENT.test(before)) continue;
    if (!css && isRecordNumber(m[0]) && !COLOUR_CONTEXT.test(before)) continue;
    out.push({ line: line(m.index), text: m[0], kind: 'hex' });
  }
  for (const m of text.matchAll(FUNCTION)) {
    out.push({ line: line(m.index), text: `${m[0].slice(0, m[0].indexOf('('))}(…)`, kind: 'function' });
  }
  if (css) {
    for (const m of text.matchAll(KEYWORD)) out.push({ line: line(m.index), text: m[0], kind: 'keyword' });
  }
  return out.sort((a, b) => a.line - b.line);
}

// WHY: the reason is required; a bare marker excuses nothing and is reported as such.
export const COLOUR_MARKER_FORMAT = '<!-- design-colour: reviewed - <why no token can do this> -->';
const COLOUR_MARKER = /^\s*(?:<!--|\/\/|\/\*)\s*design-colour:\s*reviewed\b(.*)$/;

function colourMarkers(source: string): Map<number, 'reason' | 'bare'> {
  const out = new Map<number, 'reason' | 'bare'>();
  source.split('\n').forEach((text, i) => {
    const m = COLOUR_MARKER.exec(text);
    if (!m) return;
    const rest = m[1].replace(/(?:-->|\*\/)\s*$/, '').trim();
    out.set(i + 2, /^[-–—]\s*\S/.test(rest) ? 'reason' : 'bare');
  });
  return out;
}

function applyMarkers(found: ColourFinding[], source: string): ColourFinding[] {
  const marks = colourMarkers(source);
  if (marks.size === 0) return found;
  return found.flatMap((f) => {
    const mark = marks.get(f.line);
    if (mark === 'reason') return [];
    return [mark === 'bare' ? { ...f, bareMarker: true } : f];
  });
}

export function findColours(path: string, source: string): ColourFinding[] {
  if (!isColourCheckedPath(path)) return [];
  const code = norm(path).endsWith('.svelte') ? blankSvelteComments(source) : blankJsComments(source);
  return applyMarkers(coloursIn(code, 0, code, false), source);
}

const KEYWORD_NAMES = (
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood ' +
  'cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray ' +
  'darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen ' +
  'darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue ' +
  'firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew ' +
  'hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan ' +
  'lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray ' +
  'lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue ' +
  'mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred ' +
  'midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid ' +
  'palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple ' +
  'rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue ' +
  'slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white ' +
  'whitesmoke yellow yellowgreen'
).split(' ');

// WHY: a keyword inside `--white`, `white-space`, `gray-text` or `tan(` is not a colour.
const KEYWORD = new RegExp(`(?<![\\w-])(?:${KEYWORD_NAMES.join('|')})(?![\\w(-])`, 'gi');

// WHY: a `{` or a `#fff` inside a comment or string must not be read as CSS; newlines keep lines right.
function maskCss(css: string): string {
  const out = css.split('');
  const n = css.length;
  for (let i = 0; i < n; i++) {
    if (css[i] === '/' && css[i + 1] === '*') {
      const close = css.indexOf('*/', i + 2);
      const end = close < 0 ? n : close + 2;
      blank(out, i, end);
      i = end - 1;
    } else if (css[i] === '"' || css[i] === "'") {
      const quote = css[i];
      let k = i + 1;
      while (k < n && css[k] !== quote && css[k] !== '\n') k += css[k] === '\\' ? 2 : 1;
      blank(out, i + 1, Math.min(k, n));
      i = k;
    }
  }
  return out.join('');
}

function splitSelectorList(prelude: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < prelude.length; i++) {
    const ch = prelude[i];
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      parts.push(prelude.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(prelude.slice(start));
  return parts;
}

// WHY: `:root .panel` and `:root > body` style elements; only a compound `:root` defines tokens.
const COMPOUND_ROOT = /^:root(?:\[[^\]]*\]|:[\w-]+(?:\((?:[^()]|\([^()]*\))*\))?|\.[\w-]+)*$/;

function isTokenBlock(prelude: string): boolean {
  return splitSelectorList(prelude).every((part) => COMPOUND_ROOT.test(part.trim()));
}

// WHY: only a custom property declared directly in a compound `:root` block is a token; `:root {
// color: #123 }` and a rule nested in `:root` are read. A selector (`#fade { }`) is never read.
export function findCssColours(css: string): ColourFinding[] {
  const code = maskCss(css);
  const out: ColourFinding[] = [];
  const openBlockIsTokenBlock: boolean[] = [];
  let segmentStart = 0;
  let parens = 0;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (ch === '(') parens++;
    else if (ch === ')') parens = Math.max(0, parens - 1);
    else if (parens === 0 && (ch === '{' || ch === ';' || ch === '}')) {
      const segment = code.slice(segmentStart, i);
      if (ch === '{') {
        openBlockIsTokenBlock.push(isTokenBlock(segment.trim()));
      } else {
        const colon = segment.indexOf(':');
        if (colon >= 0 && openBlockIsTokenBlock.length > 0) {
          const isToken = openBlockIsTokenBlock[openBlockIsTokenBlock.length - 1] && segment.slice(0, colon).trim().startsWith('--');
          if (!isToken) out.push(...coloursIn(segment.slice(colon + 1), segmentStart + colon + 1, code, true));
        }
        if (ch === '}') openBlockIsTokenBlock.pop();
      }
      segmentStart = i + 1;
    }
  }
  return applyMarkers(out, css);
}

export interface CssColourReport {
  all: ColourFinding[];
  failing: ColourFinding[];
  existing: ColourFinding[];
}

// MUST-MATCH(ratchetRules.ts): `changed` is null for a new file (every line is new) and undefined
// when the diff does not mention the file (no line changed).
export function ratchetCssColours(css: string, changed: ReadonlySet<number> | null | undefined): CssColourReport {
  const all = findCssColours(css);
  const failing = all.filter((f) => touchesLines(changed, f.line, f.line));
  return { all, failing, existing: all.filter((f) => !failing.includes(f)) };
}

export interface TreeCheck {
  styleTags: Array<DesignFinding & { path: string }>;
  tableTags: Array<DesignFinding & { path: string; tag: TableTag }>;
  colours: Array<ColourFinding & { path: string }>;
  files: number;
  // WHY: the global.css ratchet is reported separately and is not counted here.
  failing: number;
}

export function checkTree(sources: ReadonlyMap<string, string>): TreeCheck {
  const styleTags: TreeCheck['styleTags'] = [];
  const tableTags: TreeCheck['tableTags'] = [];
  const colours: TreeCheck['colours'] = [];
  let files = 0;
  for (const [rawPath, source] of [...sources].sort(([a], [b]) => a.localeCompare(b))) {
    const path = norm(rawPath);
    let read = false;
    if (isStyleCheckedPath(path)) {
      read = true;
      for (const f of findStyleTags(source)) styleTags.push({ ...f, path });
    }
    if (isTableCheckedPath(path)) for (const f of findTableTags(source)) tableTags.push({ ...f, path });
    if (isColourCheckedPath(path)) {
      read = true;
      for (const f of findColours(path, source)) colours.push({ ...f, path });
    }
    if (read) files++;
  }
  return { styleTags, tableTags, colours, files, failing: styleTags.length + tableTags.length + colours.length };
}
