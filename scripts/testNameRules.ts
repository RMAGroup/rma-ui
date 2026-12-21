/**
 * INVARIANT(testNameRules.test.ts): every test is named
 * `{ThingUnderTest}_{Opener}{Scenario}_Should{Expected}`, the openers matching the server's. Names
 * are literals, so `.each` and computed names fail, and `.only` never reaches a commit. No ratchet
 * and no reviewed marker: every test is born conforming. The rule: skill `writing-client-tests`.
 */

import { blankJsComments } from './jsComments';

// WHY: `[A-Za-z]` not `\w`, because `\w` matches `_` and would let a four-part name through.
export const TEST_NAME = /^[A-Za-z][A-Za-z0-9]*_(With|Without|When|For|After|Before|On|Outside)[A-Za-z0-9]+_Should[A-Za-z0-9]+$/;

export const DESCRIBE_NAME = /^[A-Za-z][A-Za-z0-9]*$/;

export interface TestNameProblem {
  line: number;
  name: string;
  problem: string;
}

const REGEX_AFTER = new Set('(,=:[!&|?{;+-*%<>~^');

// WHY: a template's `${...}` is code again, so a name inside one is still found.
export function codeMask(code: string): boolean[] {
  const n = code.length;
  const mask = new Array<boolean>(n).fill(true);
  const templateReopenDepths: number[] = [];
  let depth = 0;
  let prev = '';
  let i = 0;

  const scanTemplate = (from: number): number => {
    for (let k = from; k < n; k++) {
      mask[k] = false;
      if (code[k] === '\\') {
        if (k + 1 < n) mask[k + 1] = false;
        k++;
      } else if (code[k] === '`') {
        return k + 1;
      } else if (code[k] === '$' && code[k + 1] === '{') {
        mask[k + 1] = false;
        templateReopenDepths.push(depth);
        depth++;
        return k + 2;
      }
    }
    return n;
  };

  while (i < n) {
    const ch = code[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      mask[i] = false;
      let k = i + 1;
      for (; k < n && code[k] !== '\n'; k++) {
        mask[k] = false;
        if (code[k] === '\\') {
          if (k + 1 < n) mask[k + 1] = false;
          k++;
        } else if (code[k] === ch) break;
      }
      i = k + 1;
      prev = ch;
      continue;
    }
    if (ch === '`') {
      mask[i] = false;
      i = scanTemplate(i + 1);
      prev = '`';
      continue;
    }
    if (ch === '/' && (REGEX_AFTER.has(prev) || prev === '' || /\b(return|typeof|in|of)$/.test(code.slice(Math.max(0, i - 7), i).trimEnd()))) {
      let k = i + 1;
      let inClass = false;
      let closed = -1;
      for (; k < n && code[k] !== '\n'; k++) {
        if (code[k] === '\\') k++;
        else if (code[k] === '[') inClass = true;
        else if (code[k] === ']') inClass = false;
        else if (code[k] === '/' && !inClass) {
          closed = k;
          break;
        }
      }
      if (closed > 0) {
        for (let j = i; j <= closed; j++) mask[j] = false;
        i = closed + 1;
        prev = ')';
        continue;
      }
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (templateReopenDepths.length > 0 && templateReopenDepths[templateReopenDepths.length - 1] === depth) {
        templateReopenDepths.pop();
        mask[i] = false;
        i = scanTemplate(i + 1);
        prev = '`';
        continue;
      }
    }
    prev = ch;
    i++;
  }
  return mask;
}

function closingParen(code: string, mask: readonly boolean[], open: number): number {
  let depth = 0;
  for (let k = open; k < code.length; k++) {
    if (!mask[k]) continue;
    if (code[k] === '(') depth++;
    else if (code[k] === ')' && --depth === 0) return k;
  }
  return -1;
}

function literalAt(code: string, at: number): { value: string } | { raw: string } {
  let k = at;
  while (k < code.length && /\s/.test(code[k])) k++;
  const quote = code[k];
  if (quote === "'" || quote === '"' || quote === '`') {
    let value = '';
    for (let j = k + 1; j < code.length; j++) {
      const c = code[j];
      if (c === '\\') {
        value += code[j + 1] ?? '';
        j++;
        continue;
      }
      if (c === quote) return { value };
      if (quote === '`' && c === '$' && code[j + 1] === '{') break;
      if (c === '\n' && quote !== '`') break;
      value += c;
    }
  }
  const end = code.indexOf(',', k);
  return { raw: code.slice(k, end < 0 ? Math.min(code.length, k + 60) : Math.min(end, k + 60)).trim() };
}

const CALL = /(?<![\w$.])(describe|test|it)((?:\.[A-Za-z]+)*)\s*\(/g;
const CONDITIONAL = new Set(['if', 'skipIf', 'todoIf', 'failingIf']);

interface Call {
  kind: 'describe' | 'test';
  index: number;
  line: number;
  modifiers: string[];
  argsOpen: number;
}

export function findTestNameProblems(source: string): TestNameProblem[] {
  const code = blankJsComments(source);
  const mask = codeMask(code);
  const lineAt = (index: number) => code.slice(0, index).split('\n').length;
  const problems: TestNameProblem[] = [];

  const calls: Call[] = [];
  for (const m of code.matchAll(CALL)) {
    if (!mask[m.index]) continue;
    const modifiers = m[2] ? m[2].slice(1).split('.') : [];
    let argsOpen = m.index + m[0].length - 1;
    if (modifiers.some((mod) => CONDITIONAL.has(mod))) {
      // WHY: in `test.if(cond)('name', ...)` the name is in the second call.
      const close = closingParen(code, mask, argsOpen);
      if (close < 0) continue;
      let k = close + 1;
      while (k < code.length && /\s/.test(code[k])) k++;
      if (code[k] !== '(') continue;
      argsOpen = k;
    }
    calls.push({ kind: m[1] === 'describe' ? 'describe' : 'test', index: m.index, line: lineAt(m.index), modifiers, argsOpen });
  }

  const describes: Array<{ name: string | null; from: number; to: number }> = [];
  for (const call of calls) {
    if (call.kind !== 'describe') continue;
    const close = closingParen(code, mask, call.argsOpen);
    const lit = literalAt(code, call.argsOpen + 1);
    describes.push({ name: 'value' in lit ? lit.value : null, from: call.argsOpen, to: close < 0 ? code.length : close });
  }

  for (const call of calls) {
    const lit = literalAt(code, call.argsOpen + 1);
    const shown = 'value' in lit ? lit.value : lit.raw;
    const report = (problem: string) => problems.push({ line: call.line, name: shown, problem });

    if (call.modifiers.includes('only')) report(`${call.kind}.only must never be committed`);
    if (call.modifiers.includes('each')) {
      report(`${call.kind}.each builds names at run time - write one literal-named test and loop over the cases inside it`);
      continue;
    }
    if (!('value' in lit)) {
      report('the name is not a literal string, so it cannot be checked');
      continue;
    }

    if (call.kind === 'describe') {
      if (!DESCRIBE_NAME.test(lit.value)) report('a describe is named after the thing under test: one identifier');
      continue;
    }

    if (!TEST_NAME.test(lit.value)) {
      report('not {ThingUnderTest}_{Opener}{Scenario}_Should{Expected}');
      continue;
    }
    const inner = describes.filter((d) => d.from < call.index && call.index < d.to).sort((a, b) => b.from - a.from)[0];
    if (inner?.name && DESCRIBE_NAME.test(inner.name) && !lit.value.startsWith(`${inner.name}_`)) {
      report(`inside describe('${inner.name}') the name must start with ${inner.name}_`);
    }
  }
  return problems;
}
