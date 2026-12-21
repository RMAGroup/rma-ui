// WHY: designRules.ts and componentClassRules.ts share this so a colour or class named in a
// comment is not read as one. Import-free, so both stay unit-testable without the filesystem or git.

// WHY: newlines are kept so line numbers in findings survive the blanking.
export function blank(out: string[], from: number, to: number) {
  for (let k = from; k < to; k++) if (out[k] !== '\n') out[k] = ' ';
}

const REGEX_AFTER = new Set('(,=:[!&|?{;+-*%<>~^');

// WHY: it reads the code just far enough that a `//` inside a string (`'https://x'`), a template
// literal (with `${...}` nesting) or a regex literal is not taken for a comment.
export function blankJsComments(code: string): string {
  const out = code.split('');
  const n = code.length;

  // WHY: a string ends with its line, so an unclosed quote cannot swallow the rest of the file.
  const stringEnd = (open: number): number => {
    const quote = code[open];
    for (let k = open + 1; k < n; k++) {
      if (code[k] === '\n') return k;
      if (code[k] === '\\') k++;
      else if (code[k] === quote) return k + 1;
    }
    return n;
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

  // WHY: `untilBrace` makes the same scan serve a `${...}` inside a template literal: it stops after the closing `}`.
  const scan = (from: number, untilBrace: boolean): number => {
    let depth = 0;
    let prev = '';
    for (let i = from; i < n; i++) {
      const ch = code[i];
      const next = code[i + 1];
      if (/\s/.test(ch)) continue;
      if (ch === '/' && next === '/') {
        const nl = code.indexOf('\n', i);
        const end = nl < 0 ? n : nl;
        blank(out, i, end);
        i = end - 1;
        continue;
      }
      if (ch === '/' && next === '*') {
        const close = code.indexOf('*/', i + 2);
        const end = close < 0 ? n : close + 2;
        blank(out, i, end);
        i = end - 1;
        continue;
      }
      if (ch === '"' || ch === "'") {
        i = stringEnd(i) - 1;
        prev = ch;
        continue;
      }
      if (ch === '`') {
        let k = i + 1;
        while (k < n && code[k] !== '`') {
          if (code[k] === '\\') k += 2;
          else if (code[k] === '$' && code[k + 1] === '{') k = scan(k + 2, true) + 1;
          else k++;
        }
        i = k;
        prev = '`';
        continue;
      }
      if (ch === '/' && REGEX_AFTER.has(prev || '(')) {
        const end = regexEnd(i);
        if (end > 0) {
          i = end - 1;
          prev = ')';
          continue;
        }
      }
      if (ch === '{') depth++;
      else if (ch === '}') {
        if (untilBrace && depth === 0) return i;
        depth--;
      }
      prev = ch;
    }
    return n;
  };

  scan(0, false);
  return out.join('');
}
