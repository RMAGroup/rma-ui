// INVARIANT(componentClassRules.test.ts): over every .svelte under src/, a file outside
// src/lib/components/ never writes a class COMPONENT_CLASS_OWNERS maps to a component (compose the
// component instead), and a class written in two or more files fails unless KNOWN_CROSS_FILE_REPEATS
// lists it; a listed class that stops repeating fails too, so the list only shrinks. Static parts of
// `class="..."`, strings in `class={...}` that are not data (comparison, call argument, key) and
// `class:name` all count. There is no escape comment: use the component or give it a variant prop.
// Rule: styling-conventions rule 5 and reviewing-code, "Shared Components Own Their Classes".

import { blankJsComments } from './jsComments';
import { maskNonMarkup } from './nativeControlRules';

export const COMPONENTS_DIR = 'src/lib/components/';

export interface ClassOwner {
  component: string;
  path: string;
  // WHY: the parts of a component split across files may emit its classes without counting as a
  // repeat; listed one by one so no directory is exempt.
  files?: readonly string[];
  classes: readonly string[];
  families?: readonly string[];
}

export const COMPONENT_CLASS_OWNERS: readonly ClassOwner[] = [
  {
    component: 'FormLayout',
    path: 'src/lib/components/layout/FormLayout.svelte',
    classes: ['vr-layout', 'vr-layout--single', 'vr-layout--status', 'vr-layout__rail', 'vr-layout__scroll', 'vr-layout__end', 'vr-layout__status'],
  },
  {
    component: 'FormSectionList',
    path: 'src/lib/components/layout/FormSectionList.svelte',
    classes: ['vr-rail', 'vr-rail__list', 'vr-rail__item', 'vr-rail__item--active', 'vr-rail__label', 'vr-rail__divider'],
  },
  {
    component: 'ToolbarActions',
    path: 'src/lib/components/layout/ToolbarActions.svelte',
    classes: [
      'toolbar-actions',
      'toolbar-actions__buttons',
      'toolbar-actions__back',
      'toolbar-actions__more',
      'toolbar-actions__menu',
      'toolbar-actions__hint',
      'toolbar-actions__secondary-btn',
    ],
  },
  {
    component: 'MenuHeading',
    path: 'src/lib/components/header-and-nav/MenuHeading.svelte',
    classes: ['menu-heading'],
  },
  {
    component: 'InlineConfirm',
    path: 'src/lib/components/elements/InlineConfirm.svelte',
    classes: [],
    families: ['inline-confirm'],
  },
  {
    // WHY: `chip-list` is not listed because other pages write it by hand.
    component: 'Chip',
    path: 'src/lib/components/elements/Chip.svelte',
    classes: ['chip', 'chip__label', 'chip-remove', 'chip--disabled'],
  },
  {
    // WHY: only the modifier is owned; `view-toolbar` and its zones are hand-written by the detail and
    // form pages (KNOWN_CROSS_FILE_REPEATS).
    component: 'ViewToolbar',
    path: 'src/lib/components/layout/ViewToolbar.svelte',
    classes: ['view-toolbar--single-row'],
  },
  {
    // WHY: `md-count` itself is hand-written by other pages, so only the noun is owned.
    component: 'Count',
    path: 'src/lib/components/elements/Count.svelte',
    classes: ['md-count__noun'],
  },
  {
    // WHY: `metric-inline` is not listed: pages write it by hand (KNOWN_CROSS_FILE_REPEATS).
    component: 'Metric',
    path: 'src/lib/components/elements/Metric.svelte',
    classes: [],
    families: ['metric'],
  },
  {
    component: 'Badge',
    path: 'src/lib/components/elements/Badge.svelte',
    classes: [
      'panel-chip',
      'panel-chip-danger',
      'panel-chip-info',
      'panel-chip-env-staging',
      'panel-chip-env-local',
    ],
    families: ['soft-badge'],
  },
  {
    // WHY: `.tab` is not listed: `<Button class={['tab', { active }]}>` is a legitimate way to give
    // a Button a tab look.
    component: 'Tabs',
    path: 'src/lib/components/layout/Tabs.svelte',
    classes: ['tabs', 'tab-content', 'tab-label', 'has-subtitle', 'tabs-toggle', 'tabs--grouped', 'tab--group-start', 'tab--group-end', 'tab-subtitle'],
    families: ['tabs-container'],
  },
  {
    // WHY: the variant words (`success`, `warning`, `danger`, `info`, `default`, `muted`) are
    // modifiers other components share (.tone-*), so they stay unowned.
    component: 'StatusText',
    path: 'src/lib/components/elements/StatusText.svelte',
    classes: ['status-text'],
  },
  {
    component: 'TextInput',
    path: 'src/lib/components/elements/TextInput.svelte',
    classes: ['text-input-clearable', 'text-input-clear'],
  },
  {
    // WHY: `select-wrapper` is shared with Select and pages write the `toolbar-*-select` widths, so
    // neither is listed.
    component: 'Selector',
    path: 'src/lib/components/elements/Selector.svelte',
    classes: ['selector-auto-width', 'selector-sizer', 'selector-list'],
    families: ['selector-trigger', 'selector-option'],
  },
  {
    component: 'ActionReasons',
    path: 'src/lib/components/elements/ActionReasons.svelte',
    classes: [],
    families: ['action-reasons'],
  },
  {
    component: 'ActionHint',
    path: 'src/lib/components/elements/ActionHint.svelte',
    classes: [],
    families: ['action-hint'],
  },
  {
    component: 'StatusMark',
    path: 'src/lib/components/elements/StatusMark.svelte',
    classes: [],
    families: ['status-mark'],
  },
  {
    component: 'NoticePill',
    path: 'src/lib/components/elements/NoticePill.svelte',
    classes: [],
    families: ['notice-pill'],
  },
  {
    // WHY: `panel-chip*` belongs to Badge and `panel-notice*` to Notice, not to Panel.
    component: 'Panel',
    path: 'src/lib/components/elements/Panel.svelte',
    classes: [
      'panel',
      'panel-head',
      'panel-head__lead',
      'panel-heading',
      'panel-heading__dot',
      'panel-heading__text',
      'panel-head__trailing',
      'panel-head__meta',
      'panel-subtitle',
    ],
  },
  {
    component: 'CopyButton',
    path: 'src/lib/components/elements/CopyButton.svelte',
    classes: [],
    families: ['copy-button'],
  },
  {
    component: 'Copyable',
    path: 'src/lib/components/elements/Copyable.svelte',
    classes: ['copy-host'],
  },
  {
    component: 'Notice',
    path: 'src/lib/components/elements/Notice.svelte',
    classes: [],
    families: ['panel-notice'],
  },
  {
    component: 'MoneyBand',
    path: 'src/lib/components/elements/MoneyBand.svelte',
    classes: [],
    families: ['money-band'],
  },
  {
    component: 'Stepper',
    path: 'src/lib/components/elements/Stepper.svelte',
    classes: [],
    families: ['stepper', 'stepper-item'],
  },
  {
    component: 'StepMap',
    path: 'src/lib/components/elements/StepMap.svelte',
    files: ['src/lib/components/elements/StepMapDrawing.svelte'],
    classes: [],
    families: ['step-map'],
  },
  {
    component: 'DetailHeader',
    path: 'src/lib/components/layout/DetailHeader.svelte',
    classes: [],
    families: ['detail-header'],
  },
  {
    component: 'DetailLayout',
    path: 'src/lib/components/layout/DetailLayout.svelte',
    classes: [],
    families: ['detail-layout'],
  },
  {
    component: 'FilterBar',
    path: 'src/lib/components/layout/FilterBar.svelte',
    classes: [],
    families: ['filter-bar'],
  },
  {
    component: 'PinnedRegion',
    path: 'src/lib/components/layout/PinnedRegion.svelte',
    classes: ['view-pinned', 'view-pinned--filter-row'],
  },
  {
    component: 'SegmentedControl',
    path: 'src/lib/components/elements/SegmentedControl.svelte',
    classes: [],
    families: ['segmented-control'],
  },
  {
    component: 'Checkbox',
    path: 'src/lib/components/elements/Checkbox.svelte',
    classes: [],
    families: ['checkbox-wrapper'],
  },
  {
    component: 'Held',
    path: 'src/lib/components/elements/Held.svelte',
    classes: ['held', 'is-held'],
  },
];

export function ownerOf(token: string, owners: readonly ClassOwner[] = COMPONENT_CLASS_OWNERS): ClassOwner | undefined {
  return owners.find(
    (o) =>
      o.classes.includes(token) ||
      (o.families ?? []).some((f) => token === f || token.startsWith(`${f}--`) || token.startsWith(`${f}__`)),
  );
}

export function isCheckedPath(path: string): boolean {
  const p = path.replace(/\\/g, '/');
  return p.startsWith('src/') && p.endsWith('.svelte') && !p.startsWith(COMPONENTS_DIR);
}

// WHY: a token touching an interpolation is only part of a name, so the hole marks where one was.
const HOLE = '\u0000';

const REGEX_AFTER = new Set('(,=:[!&|?{;+-*%<>~^');

function stringEnd(code: string, open: number): number {
  const quote = code[open];
  for (let k = open + 1; k < code.length; k++) {
    const ch = code[k];
    if (ch === '\n') return -1;
    if (ch === '\\') k++;
    else if (ch === quote) return k + 1;
  }
  return -1;
}

function templateEnd(code: string, open: number): number {
  for (let k = open + 1; k < code.length; k++) {
    const ch = code[k];
    if (ch === '\\') k++;
    else if (ch === '`') return k + 1;
    else if (ch === '$' && code[k + 1] === '{') {
      const end = expressionEnd(code, k + 1);
      if (end < 0) return -1;
      k = end - 1;
    }
  }
  return -1;
}

function regexEnd(code: string, open: number): number {
  let inClass = false;
  for (let k = open + 1; k < code.length; k++) {
    const ch = code[k];
    if (ch === '\n') return -1;
    if (ch === '\\') k++;
    else if (ch === '[') inClass = true;
    else if (ch === ']') inClass = false;
    else if (ch === '/' && !inClass) return k + 1;
  }
  return -1;
}

// WHY: strings, templates, comments and regex literals are skipped so a brace or quote inside them
// cannot unbalance the match.
export function expressionEnd(code: string, open: number): number {
  let depth = 0;
  let prev = '';
  for (let k = open; k < code.length; k++) {
    const ch = code[k];
    if (/\s/.test(ch)) continue;
    const next = code[k + 1];
    if (ch === '/' && next === '/') {
      const nl = code.indexOf('\n', k);
      if (nl < 0) return -1;
      k = nl;
      continue;
    }
    if (ch === '/' && next === '*') {
      const close = code.indexOf('*/', k + 2);
      if (close >= 0) {
        k = close + 1;
        continue;
      }
    }
    if (ch === '"' || ch === "'") {
      const end = stringEnd(code, k);
      if (end > 0) k = end - 1;
      prev = ch;
      continue;
    }
    if (ch === '`') {
      const end = templateEnd(code, k);
      if (end > 0) k = end - 1;
      prev = ch;
      continue;
    }
    // WHY: `{/if}` closes a Svelte block, so its `/` is not a regex even though it follows `{`.
    const blockClose = prev === '{' && k === open + 1;
    if (ch === '/' && !blockClose && REGEX_AFTER.has(prev)) {
      const end = regexEnd(code, k);
      if (end > 0) {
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
}

interface StringLiteral {
  text: string;
  start: number;
  end: number;
}

function stringLiterals(code: string): StringLiteral[] {
  const out: StringLiteral[] = [];
  const walk = (from: number, to: number) => {
    for (let k = from; k < to; k++) {
      const ch = code[k];
      const next = code[k + 1];
      if (ch === '/' && next === '/') {
        const nl = code.indexOf('\n', k);
        k = nl < 0 || nl > to ? to : nl;
        continue;
      }
      if (ch === '/' && next === '*') {
        const close = code.indexOf('*/', k + 2);
        if (close >= 0 && close < to) {
          k = close + 1;
          continue;
        }
      }
      if (ch === '"' || ch === "'") {
        const end = stringEnd(code, k);
        if (end > 0 && end <= to) {
          out.push({ text: code.slice(k + 1, end - 1), start: k, end });
          k = end - 1;
        }
        continue;
      }
      if (ch === '`') {
        const end = templateEnd(code, k);
        if (end < 0 || end > to) continue;
        let text = '';
        for (let j = k + 1; j < end - 1; j++) {
          if (code[j] === '\\') {
            text += code[j + 1] ?? '';
            j++;
          } else if (code[j] === '$' && code[j + 1] === '{') {
            const close = expressionEnd(code, j + 1);
            text += HOLE;
            if (close > 0) {
              walk(j + 2, close - 1);
              j = close - 1;
            }
          } else text += code[j];
        }
        out.push({ text, start: k, end });
        k = end - 1;
      }
    }
  };
  walk(0, code.length);
  return out;
}

const COMPARISON_BEFORE = /(?:===|!==|==|!=)\s*$/;
const COMPARISON_AFTER = /^\s*(?:===|!==|==|!=|in\b|instanceof\b)/;

const tokensOf = (text: string): string[] => text.split(/\s+/).filter((t) => t && !t.includes(HOLE));

// WHY: a string in a call's arguments, a member-access key, a ternary's condition or a class
// object's value is data, not a class: in a Svelte class object the keys are the classes and the
// values are conditions. A `(` or `[` after a name or value opens a call or access; after an
// operator it only groups. The outer `{...}` of `expr` is the attribute's wrapper, not an object.
function nonClassRanges(expr: string): Array<[from: number, to: number]> {
  const ranges: Array<[number, number]> = [];
  const scan = (code: string, base: number, wrapped: boolean) => {
    // WHY: one scope per open bracket. A ternary's condition runs from `operandStart` to its `?`; an
    // object value runs from `valueStart` to the next `,` or `}`, and a `:` inside it (a ternary's
    // else) leaves `valueStart` alone.
    interface Scope {
      operandStart: number;
      args: number | null;
      object: boolean;
      valueStart: number | null;
    }
    const scopes: Scope[] = [{ operandStart: 0, args: null, object: false, valueStart: null }];
    const here = () => scopes[scopes.length - 1];
    const endValue = (at: number) => {
      const scope = here();
      if (scope.object && scope.valueStart !== null) ranges.push([base + scope.valueStart, base + at]);
      scope.valueStart = null;
    };
    for (let k = 0; k < code.length; k++) {
      const ch = code[k];
      if (ch === '"' || ch === "'") {
        const end = stringEnd(code, k);
        if (end < 0) return;
        k = end - 1;
      } else if (ch === '`') {
        let j = k + 1;
        while (j < code.length && code[j] !== '`') {
          if (code[j] === '\\') j += 2;
          else if (code[j] === '$' && code[j + 1] === '{') {
            const end = expressionEnd(code, j + 1);
            if (end < 0) return;
            scan(code.slice(j + 2, end - 1), base + j + 2, false);
            j = end;
          } else j++;
        }
        k = j;
      } else if (ch === '(' || ch === '[' || ch === '{') {
        const afterValue = /(?:[\w$)\]]|\?\.)$/.test(code.slice(0, k).trimEnd());
        scopes.push({
          operandStart: k + 1,
          args: ch !== '{' && afterValue ? k : null,
          object: ch === '{' && !(wrapped && k === 0),
          valueStart: null,
        });
      } else if (ch === ')' || ch === ']' || ch === '}') {
        if (scopes.length === 1) return;
        endValue(k);
        const closed = scopes.pop()!;
        if (closed.args !== null) ranges.push([base + closed.args, base + k]);
      } else if (ch === ',' || ch === ';') {
        endValue(k);
        here().operandStart = k + 1;
      } else if (ch === ':') {
        const scope = here();
        if (scope.object && scope.valueStart === null) scope.valueStart = k + 1;
        scope.operandStart = k + 1;
      } else if (ch === '=' && code[k + 1] === '>') {
        here().operandStart = k + 2;
        k++;
      } else if (ch === '?') {
        // WHY: `??` and `?.` are not the ternary; `?.5` is.
        if (code[k + 1] === '?' || (code[k + 1] === '.' && !/\d/.test(code[k + 2] ?? ''))) k++;
        else {
          const scope = here();
          ranges.push([base + scope.operandStart, base + k]);
          scope.operandStart = k + 1;
        }
      }
    }
  };
  scan(expr, 0, true);
  return ranges;
}

// WHY: a literal result that runs into the static text beside the brace (`tone-{on ? 'ok' : 'bad'}`)
// is only part of a name, so its first (left) or last (right) word is not a class.
interface Glue {
  left?: boolean;
  right?: boolean;
}

// WHY: besides nonClassRanges, a literal compared (`kind === 'tabs'`, `'x' in obj`) is a tested
// value and one glued by `+` without a space (`'btn-' + variant`) is part of a built name; neither
// is a class. Comments are blanked first, offsets kept, so their words are never read as code.
function expressionTokens(source: string, glue: Glue = {}): string[] {
  const expr = blankJsComments(source);
  const out: string[] = [];
  let blanked = expr;
  const notClasses = nonClassRanges(expr);
  const inNonClassRange = (at: number) => notClasses.some(([from, to]) => at >= from && at < to);
  for (const lit of stringLiterals(expr)) {
    const before = expr.slice(0, lit.start);
    const after = expr.slice(lit.end);
    const comparison = COMPARISON_BEFORE.test(before) || COMPARISON_AFTER.test(after);
    const concatenated = (/^\s*\+/.test(after) && !/\s$/.test(lit.text)) || (/\+\s*$/.test(before) && !/^\s/.test(lit.text));
    if (!comparison && !concatenated && !inNonClassRange(lit.start)) {
      const words = lit.text.split(/\s+/);
      if (glue.left) words.shift();
      if (glue.right) words.pop();
      out.push(...tokensOf(words.join(' ')));
    }
    blanked = blanked.slice(0, lit.start) + ' '.repeat(lit.end - lit.start) + blanked.slice(lit.end);
  }
  for (const m of blanked.matchAll(/[{,]\s*([A-Za-z_$][\w$]*)\s*:(?!:)/g)) {
    if (!inNonClassRange(m.index)) out.push(m[1]);
  }
  return out;
}

function bracketEnd(code: string, open: number): number {
  let depth = 0;
  for (let k = open; k < code.length; k++) {
    const ch = code[k];
    if (ch === '"' || ch === "'" || ch === '`') {
      const end = ch === '`' ? templateEnd(code, k) : stringEnd(code, k);
      if (end < 0) return -1;
      k = end - 1;
    } else if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if ((ch === ')' || ch === ']' || ch === '}') && --depth === 0) return k;
  }
  return -1;
}

function topLevelOperators(code: string): Array<{ index: number; op: '?' | ':' | '&&' }> {
  const found: Array<{ index: number; op: '?' | ':' | '&&' }> = [];
  let depth = 0;
  for (let k = 0; k < code.length; k++) {
    const ch = code[k];
    if (ch === '"' || ch === "'" || ch === '`') {
      const end = ch === '`' ? templateEnd(code, k) : stringEnd(code, k);
      if (end < 0) return found;
      k = end - 1;
    } else if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') depth--;
    else if (depth === 0) {
      if (ch === '?') {
        // WHY: `??` and `?.` are not the ternary; `?.5` is.
        if (code[k + 1] === '?' || (code[k + 1] === '.' && !/\d/.test(code[k + 2] ?? ''))) k++;
        else found.push({ index: k, op: '?' });
      } else if (ch === ':') found.push({ index: k, op: ':' });
      else if (ch === '&' && code[k + 1] === '&') {
        found.push({ index: k, op: '&&' });
        k++;
      }
    }
  }
  return found;
}

function isWholeClassLiteral(code: string): boolean {
  const e = code.trim();
  const quote = e[0];
  if (quote !== '"' && quote !== "'" && quote !== '`') return false;
  const end = quote === '`' ? templateEnd(e, 0) : stringEnd(e, 0);
  if (end !== e.length) return false;
  const text = e.slice(1, -1);
  if (quote === '`' && text.includes('${')) return false;
  return text === '' || /^(\s|\\[ntr])/.test(text);
}

function everyResultAppendsWholeClasses(code: string): boolean {
  const e = code.trim();
  if (e.startsWith('(') && bracketEnd(e, 0) === e.length - 1) return everyResultAppendsWholeClasses(e.slice(1, -1));
  const ops = topLevelOperators(e);
  const question = ops.find((o) => o.op === '?');
  if (question) {
    // WHY: a `?` inside the then-branch opens a nested ternary with its own `:`.
    let nested = 0;
    for (const o of ops) {
      if (o.index <= question.index) continue;
      if (o.op === '?') nested++;
      else if (o.op === ':' && nested-- === 0) {
        return everyResultAppendsWholeClasses(e.slice(question.index + 1, o.index)) && everyResultAppendsWholeClasses(e.slice(o.index + 1));
      }
    }
    return false;
  }
  const and = ops.filter((o) => o.op === '&&').pop();
  if (and) return isWholeClassLiteral(e.slice(and.index + 2));
  return isWholeClassLiteral(e);
}

// WHY: only when every result is an empty or space-led literal (`{on ? ' is-open' : ''}`) is the
// class written right before the brace complete; a variable, call, `??`, `||` or `${` result can
// extend it, so `btn-{variant}` is only part of a name.
function appendsWholeClasses(expr: string): boolean {
  return everyResultAppendsWholeClasses(expr.trim().replace(/^\{/, '').replace(/\}$/, ''));
}

// WHY: in a quoted value a token glued to an interpolation is only part of a name and is dropped,
// except the token before one that only appends whole classes (`foo{on ? ' bar' : ''}`); the token
// after the brace stays dropped, since the appended text may run into it.
export function classValueTokens(value: string): string[] {
  const first = value[0];
  if (first === '{') return expressionTokens(value);
  if (first !== '"' && first !== "'") return tokensOf(value);

  const inner = value.slice(1, value.endsWith(first) && value.length > 1 ? -1 : undefined);
  const out: string[] = [];
  let staticText = '';
  for (let k = 0; k < inner.length; k++) {
    if (inner[k] === '{') {
      const end = expressionEnd(inner, k);
      if (end > 0) {
        const expr = inner.slice(k, end);
        out.push(...expressionTokens(expr, { left: k > 0 && !/\s/.test(inner[k - 1]), right: end < inner.length && !/\s/.test(inner[end]) }));
        // WHY: a token ending in `-` or `_` starts a name (`icon-`) whatever the brace appends.
        staticText += appendsWholeClasses(expr) && !/[-_]$/.test(staticText) ? ` ${HOLE}` : HOLE;
        k = end - 1;
        continue;
      }
    }
    staticText += inner[k];
  }
  return [...tokensOf(staticText), ...out];
}

interface RawClassAttribute {
  line: number;
  endLine: number;
  tagLine: number;
  tag: string;
  tokens: string[];
}

export function extractClassAttributes(source: string): RawClassAttribute[] {
  const code = maskNonMarkup(source);
  const n = code.length;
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

  const out: RawClassAttribute[] = [];

  const readTag = (open: number): number => {
    let k = open + 1;
    while (k < n && /[\w:.$-]/.test(code[k])) k++;
    const tag = code.slice(open + 1, k);
    const tagLine = lineAt(open);
    while (k < n) {
      while (k < n && /\s/.test(code[k])) k++;
      if (k >= n) return n;
      if (code[k] === '>') return k + 1;
      if (code[k] === '/' && code[k + 1] === '>') return k + 2;
      if (code[k] === '{') {
        const end = expressionEnd(code, k);
        k = end > 0 ? end : k + 1;
        continue;
      }
      const nameStart = k;
      while (k < n && !/[\s=>{]/.test(code[k]) && !(code[k] === '/' && code[k + 1] === '>')) k++;
      const name = code.slice(nameStart, k);
      if (k === nameStart) {
        k++;
        continue;
      }
      let valueStart = -1;
      let valueEnd = -1;
      let j = k;
      while (j < n && /\s/.test(code[j])) j++;
      if (code[j] === '=') {
        j++;
        while (j < n && /\s/.test(code[j])) j++;
        valueStart = j;
        const quote = code[j];
        if (quote === '"' || quote === "'") {
          // WHY: a quoted value holds {expressions} that may use the same quote, so they are skipped whole.
          let q = j + 1;
          let closed = false;
          while (q < n) {
            if (code[q] === quote) {
              closed = true;
              break;
            }
            if (code[q] === '{') {
              const end = expressionEnd(code, q);
              if (end > 0) {
                q = end;
                continue;
              }
            }
            q++;
          }
          valueEnd = closed ? q + 1 : j + 1;
        } else if (quote === '{') {
          const end = expressionEnd(code, j);
          valueEnd = end > 0 ? end : j + 1;
        } else {
          let q = j;
          while (q < n && !/[\s>]/.test(code[q])) q++;
          valueEnd = q;
        }
        k = valueEnd;
      }

      if (name === 'class' && valueStart >= 0) {
        out.push({
          line: lineAt(nameStart),
          endLine: lineAt(Math.max(nameStart, valueEnd - 1)),
          tagLine,
          tag,
          tokens: classValueTokens(code.slice(valueStart, valueEnd)),
        });
      } else if (name.startsWith('class:') && name.length > 'class:'.length) {
        const className = name.slice('class:'.length);
        out.push({
          line: lineAt(nameStart),
          endLine: lineAt(Math.max(nameStart, (valueEnd > 0 ? valueEnd : k) - 1)),
          tagLine,
          tag,
          tokens: [className],
        });
      }
    }
    return n;
  };

  let i = 0;
  while (i < n) {
    const ch = code[i];
    if (ch === '{') {
      // WHY: no markup lives inside a text-level `{...}`, so it is skipped whole.
      const end = expressionEnd(code, i);
      i = end > 0 ? end : i + 1;
    } else if (ch === '<' && /[A-Za-z]/.test(code[i + 1] ?? '')) {
      i = readTag(i);
    } else i++;
  }
  return out;
}

export interface ComponentClassUse {
  line: number;
  endLine: number;
  owner: ClassOwner;
  classes: string[];
}

export function extractComponentClassUses(source: string, owners: readonly ClassOwner[] = COMPONENT_CLASS_OWNERS): ComponentClassUse[] {
  const uses: ComponentClassUse[] = [];
  for (const attr of extractClassAttributes(source)) {
    const byOwner = new Map<ClassOwner, string[]>();
    for (const token of attr.tokens) {
      const owner = ownerOf(token, owners);
      if (!owner) continue;
      const list = byOwner.get(owner) ?? [];
      if (!list.includes(token)) list.push(token);
      byOwner.set(owner, list);
    }
    for (const [owner, classes] of byOwner) {
      uses.push({
        line: attr.line,
        endLine: attr.endLine,
        owner,
        classes,
      });
    }
  }
  return uses;
}

export interface ComponentClassFinding {
  line: number;
  endLine: number;
  component: string;
  componentPath: string;
  classes: string[];
}

// WHY: every line counts, not only changed ones: the rule is repo-wide, not a ratchet.
export function findComponentClasses(
  path: string,
  source: string,
  owners: readonly ClassOwner[] = COMPONENT_CLASS_OWNERS,
): ComponentClassFinding[] {
  if (!isCheckedPath(path)) return [];
  const findings: ComponentClassFinding[] = [];
  for (const use of extractComponentClassUses(source, owners)) {
    findings.push({
      line: use.line,
      endLine: use.endLine,
      component: use.owner.component,
      componentPath: use.owner.path,
      classes: use.classes,
    });
  }
  return findings;
}

export interface ComponentClassCounts {
  byComponent: Record<string, number>;
  total: number;
}

export function countComponentClasses(
  path: string,
  source: string,
  owners: readonly ClassOwner[] = COMPONENT_CLASS_OWNERS,
): ComponentClassCounts {
  const byComponent: Record<string, number> = {};
  let total = 0;
  if (isCheckedPath(path)) {
    for (const use of extractComponentClassUses(source, owners)) {
      total++;
      byComponent[use.owner.component] = (byComponent[use.owner.component] ?? 0) + 1;
    }
  }
  return { byComponent, total };
}

// WHY: the slice whose extracted component removes a repeat: 4 list header, 5 detail islands,
// 6 form; 'as touched' goes when a change next touches its files.
export type Slice = 1 | 2 | 3 | 4 | 5 | 6 | 'as touched';

export function describeSlice(slice: Slice): string {
  return slice === 'as touched' ? 'no slice owns it, it goes as its files are touched' : `VP-98 slice ${slice} removes it`;
}

export function sliceLabel(slice: Slice): string {
  return slice === 'as touched' ? slice : `slice ${slice}`;
}

// INVARIANT(componentClassRules.test.ts): this is debt, not an allow-list. A listed class warns; a
// listed class that stops repeating fails until its entry is deleted, and a class mapped in
// COMPONENT_CLASS_OWNERS may not stay listed, so the list only shrinks. Never add a class here to
// make a new repeat pass: use or extend a component. One more file writing a listed class only
// warns, and review treats it as P1.
export const KNOWN_CROSS_FILE_REPEATS: Readonly<Record<string, Slice>> = {
  'md-count': 4,

  'select-wrapper': 6,
  'text-input-field': 6,

  muted: 'as touched',
};

export function isRepeatScanPath(path: string): boolean {
  const p = path.replace(/\\/g, '/');
  return p.startsWith('src/') && p.endsWith('.svelte');
}

// WHY: a class written twice in one file counts once: a repeat inside a file is a snippet's job.
export function repeatTokens(source: string): Set<string> {
  const out = new Set<string>();
  for (const attr of extractClassAttributes(source)) {
    for (const token of attr.tokens) out.add(token);
  }
  return out;
}

export interface CrossFileRepeat {
  token: string;
  files: string[];
  owner?: ClassOwner;
  leaks?: string[];
}

// WHY: for a mapped class only another component counts as a repeat; a page writing it is already
// the owner check's finding and is not reported twice.
export function findCrossFileRepeats(
  tokensByFile: ReadonlyMap<string, ReadonlySet<string>>,
  owners: readonly ClassOwner[] = COMPONENT_CLASS_OWNERS,
): CrossFileRepeat[] {
  const filesByToken = new Map<string, string[]>();
  for (const [path, tokens] of tokensByFile) {
    for (const token of tokens) {
      const list = filesByToken.get(token) ?? [];
      list.push(path);
      filesByToken.set(token, list);
    }
  }

  const repeats: CrossFileRepeat[] = [];
  for (const [token, files] of filesByToken) {
    if (files.length < 2) continue;
    const owner = ownerOf(token, owners);
    if (!owner) {
      repeats.push({ token, files: [...files].sort() });
      continue;
    }
    const legitimate = new Set([owner.path, ...(owner.files ?? [])]);
    const leaks = files.filter((f) => !legitimate.has(f) && f.startsWith(COMPONENTS_DIR));
    if (leaks.length === 0) continue;
    repeats.push({ token, files: files.filter((f) => legitimate.has(f) || leaks.includes(f)).sort(), owner, leaks: leaks.sort() });
  }
  return repeats.sort((a, b) => a.token.localeCompare(b.token));
}

export interface RepeatReport {
  failing: CrossFileRepeat[];
  known: Array<CrossFileRepeat & { slice: Slice }>;
  stale: Array<{ token: string; slice: Slice }>;
}

export function classifyRepeats(
  repeats: readonly CrossFileRepeat[],
  debt: Readonly<Record<string, Slice>> = KNOWN_CROSS_FILE_REPEATS,
): RepeatReport {
  const failing: CrossFileRepeat[] = [];
  const known: RepeatReport['known'] = [];
  const repeating = new Set<string>();
  for (const repeat of repeats) {
    repeating.add(repeat.token);
    const slice = Object.hasOwn(debt, repeat.token) ? debt[repeat.token] : undefined;
    if (slice === undefined) failing.push(repeat);
    else known.push({ ...repeat, slice });
  }
  const stale = Object.entries(debt)
    .filter(([token]) => !repeating.has(token))
    .map(([token, slice]) => ({ token, slice }));
  return { failing, known, stale };
}

export interface RepoCheckOptions {
  owners?: readonly ClassOwner[];
  debt?: Readonly<Record<string, Slice>>;
}

export interface RepoCheck {
  ownerFindings: Array<ComponentClassFinding & { path: string }>;
  usesByComponent: Record<string, number>;
  ownerCheckedFiles: number;
  scannedFiles: number;
  repeats: RepeatReport;
  failing: number;
  exitCode: 0 | 1;
}

// WHY: no git and no changed lines: a mapped class on an untouched line fails like one on a new
// line. Known debt alone exits 0.
export function checkRepo(sources: ReadonlyMap<string, string>, options: RepoCheckOptions = {}): RepoCheck {
  const owners = options.owners ?? COMPONENT_CLASS_OWNERS;
  const ownerFindings: RepoCheck['ownerFindings'] = [];
  const usesByComponent: Record<string, number> = {};
  const tokensByFile = new Map<string, ReadonlySet<string>>();
  let ownerCheckedFiles = 0;

  for (const [path, source] of [...sources].sort(([a], [b]) => a.localeCompare(b))) {
    if (isRepeatScanPath(path)) tokensByFile.set(path, repeatTokens(source));
    if (!isCheckedPath(path)) continue;
    ownerCheckedFiles++;
    for (const finding of findComponentClasses(path, source, owners)) ownerFindings.push({ ...finding, path });
    const counts = countComponentClasses(path, source, owners);
    for (const [component, n] of Object.entries(counts.byComponent)) usesByComponent[component] = (usesByComponent[component] ?? 0) + n;
  }

  const repeats = classifyRepeats(findCrossFileRepeats(tokensByFile, owners), options.debt ?? KNOWN_CROSS_FILE_REPEATS);
  const failing = ownerFindings.length + repeats.failing.length + repeats.stale.length;
  return {
    ownerFindings,
    usesByComponent,
    ownerCheckedFiles,
    scannedFiles: tokensByFile.size,
    repeats,
    failing,
    exitCode: failing > 0 ? 1 : 0,
  };
}

export function describeOwner(f: Pick<ComponentClassFinding, 'classes' | 'component' | 'componentPath'>): string {
  const names = f.classes.map((c) => `\`${c}\``).join(', ');
  return `${names} ${f.classes.length === 1 ? 'belongs' : 'belong'} to \`${f.component}\` (${f.componentPath})`;
}
