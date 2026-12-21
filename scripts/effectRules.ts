/**
 * INVARIANT(effectRules.test.ts): pure, no filesystem or git, so the rules stay unit tested.
 * WHY: every `$effect` loop seen had one mechanism: the effect read a value that something it
 * triggered wrote, usually inside a method such as `execute()`. So the checks read the effect's
 * shape, not what a method writes. An identity guard (`id !== this.loadedId`, then assigned)
 * excuses self-write and guard-flag, never a loader called outside `untrack`. Opt-out marker on the
 * line above `$effect(`:
 *   // effect: reviewed - <why the reads and writes cannot cycle>
 * The rules: skills `writing-svelte` and `keeping-components-render-only`.
 */

import { isPrimitivePath, touchesLines } from './ratchetRules';

export type EffectFindingKind = 'untracked-call' | 'self-write' | 'guard-flag' | 'component-effect' | 'route-params';

export interface EffectFinding {
  kind: EffectFindingKind;
  line: number;
  // WHY: a marker on the line above belongs to its effect, so editing the marker touches the effect.
  startLine: number;
  endLine: number;
  detail: string;
}

export interface EffectSite {
  line: number;
  startLine: number;
  endLine: number;
  body: string;
  reviewed: boolean;
}

// WHY: the reason is required; a bare marker does not opt the effect out.
export const REVIEWED_MARKER = /\/\/\s*effect:\s*reviewed\s*[-\u2013\u2014]\s*\S/;

const ANY_MARKER = /\/\/\s*effect:\s*reviewed\b/;

const LOADER_METHOD =
  /^(load\w*|subscribe\w*|execute\w*|fetch\w*|refresh\w*|reload\w*|start\w*|stop\w*|dispose|reset\w*|init\w*|sync\w*|send\w*|submit\w*|apply\w*)$/;

const STATEFUL_RECEIVER = /(Orchestrator|Handler|Store|Machine|Context|State)$/;

const GUARD_FLAG = /^(initialized|initialised|\w+Initialized|\w+Initialised|prev[A-Z]\w*|\w+Loaded|hasRun|didRun|ran|done|started)$/;

const OUTSIDE_WORLD_ROOTS = new Set(['document', 'window', 'localStorage', 'sessionStorage', 'navigator', 'history', 'location']);

const DOM_REF = /(Input|Element|El|Ref|Node|Canvas|Dialog|Container|Wrapper)$/;

const ROUTE_PARAMS_READ = /(?<![\w$.])route\.params\b/;

const BEYOND_A_PUSH: Array<[string, RegExp]> = [
  ['route read', /(?<![\w$.])route\b/],
  [
    'outside-world call',
    /(?<![\w$.])(?:document|window|localStorage|sessionStorage|navigator|fetch|setTimeout|setInterval|requestAnimationFrame|shipClient)\b|\baddEventListener\b/,
  ],
  ['branch', /\bif\s*\(|\bswitch\s*\(|\?(?![.?])/],
  ['assignment', /(?<![=!<>])=(?![=>])|\+\+|--/],
  ['teardown/return', /\breturn\b/],
];

function closeBrace(source: string, open: number): number {
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return source.length;
}

function closeParen(source: string, open: number): number {
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return source.length;
}

// WHY: the quotes stay so `!== ''` still reads as a comparison with a literal; length is kept so
// offsets still map to source lines.
function stripNoise(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/\/\/[^\n]*/g, (m) => ' '.repeat(m.length))
    .replace(
      /`(?:\\[\s\S]|[^`\\])*`|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g,
      (m) => m[0] + m.slice(1, -1).replace(/[^\n]/g, ' ') + m[m.length - 1],
    );
}

function scriptOnly(source: string): string {
  let out = source.replace(/[^\n]/g, ' ');
  for (const m of source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
    const start = m.index + /^<script\b[^>]*>/i.exec(m[0])![0].length;
    out = out.slice(0, start) + source.slice(start, start + m[1].length) + out.slice(start + m[1].length);
  }
  return out;
}

// CONTRACT(Svelte): an effect's teardown (`return () => ...`) runs untracked, so it is blanked with
// the `untrack(...)` calls.
export function removeUntracked(body: string): string {
  let out = body;
  let at = 0;
  for (;;) {
    const i = out.indexOf('untrack(', at);
    if (i < 0) break;
    const end = closeParen(out, i + 'untrack'.length);
    out = out.slice(0, i) + ' '.repeat(end - i) + out.slice(end);
    at = end;
  }
  for (;;) {
    const m = /return\s*(?:\(\s*\)\s*=>|function\s*\(\s*\))\s*(\{)?/.exec(out);
    if (!m) break;
    let end: number;
    if (m[1]) {
      end = closeBrace(out, m.index + m[0].length - 1);
    } else {
      const semi = out.indexOf(';', m.index);
      const nl = out.indexOf('\n', m.index);
      end = semi >= 0 && (nl < 0 || semi < nl) ? semi + 1 : nl < 0 ? out.length : nl;
    }
    out = out.slice(0, m.index) + ' '.repeat(end - m.index) + out.slice(end);
  }
  return out;
}

// WHY: `$effect.root` is a wrapper, not a site, so only `$effect` and `$effect.pre` are matched.
export function extractEffects(source: string, path = ''): EffectSite[] {
  const code = stripNoise(path.endsWith('.svelte') ? scriptOnly(source) : source);
  const sites: EffectSite[] = [];
  for (const m of code.matchAll(/\$effect(?:\.pre)?\(/g)) {
    const open = m.index + m[0].length - 1;
    const close = closeParen(code, open);
    const inner = code.slice(open + 1, close - 1);
    const head = /^\s*(?:\(\s*\)|function\s*\(\s*\))\s*(?:=>)?\s*/.exec(inner);
    if (!head) continue;
    const bodyStart = open + 1 + head[0].length;
    const body = code[bodyStart] === '{' ? code.slice(bodyStart + 1, closeBrace(code, bodyStart) - 1) : inner.slice(head[0].length);

    const line = source.slice(0, m.index).split('\n').length;
    const lineStart = source.lastIndexOf('\n', m.index - 1);
    const prevLineStart = source.lastIndexOf('\n', lineStart - 1);
    const prevLine = source.slice(prevLineStart + 1, lineStart);
    const endLine = source.slice(0, close).split('\n').length;
    const startLine = ANY_MARKER.test(prevLine) ? line - 1 : line;
    sites.push({ line, startLine, endLine, body, reviewed: REVIEWED_MARKER.test(prevLine) });
  }
  return sites;
}

function localNames(code: string): Set<string> {
  const names = new Set<string>();
  for (const m of code.matchAll(/\b(?:const|let|var)\s+(?:\{([^}]*)\}|\[([^\]]*)\]|([A-Za-z_$#][\w$]*))/g)) {
    const list = m[1] ?? m[2];
    if (list) {
      for (const part of list.split(',')) {
        const name = part.split(':').pop()?.split('=')[0]?.trim();
        if (name) names.add(name);
      }
    } else if (m[3]) {
      names.add(m[3]);
    }
  }
  for (const m of code.matchAll(/(?:\(([^()]*)\)|\b([A-Za-z_$#][\w$]*))\s*=>/g)) {
    for (const p of (m[1] ?? m[2] ?? '').split(',')) {
      const name = p.split(':')[0]?.split('=')[0]?.trim();
      if (name) names.add(name);
    }
  }
  return names;
}

// WHY: a comparison with `null`, `''` or `0` is a null/empty check, never an identity guard.
function comparedNames(code: string): Set<string> {
  const NAME = String.raw`[A-Za-z_$#][\w$]*(?:\.[A-Za-z_$#][\w$]*)*`;
  const rightName = new RegExp(`^(${NAME})`);
  const leftName = new RegExp(`(${NAME})\\s*$`);
  const names = new Set<string>();
  for (const m of code.matchAll(/(?:!==|!=)(?!=)/g)) {
    const right = code.slice(m.index + m[0].length).trimStart();
    if (/^(?:null|undefined|true|false|NaN)\b|^['"`\d-]/.test(right)) continue;
    const r = rightName.exec(right)?.[1];
    const l = leftName.exec(code.slice(Math.max(0, m.index - 200), m.index))?.[1];
    if (r) names.add(r);
    if (l) names.add(l);
  }
  return names;
}

export function analyseEffect(site: EffectSite, path = ''): EffectFinding[] {
  if (site.reviewed) return [];
  const findings: EffectFinding[] = [];

  if (path.endsWith('.svelte') && !isPrimitivePath(path)) {
    const reasons = BEYOND_A_PUSH.filter(([, re]) => re.test(site.body)).map(([name]) => name);
    if (reasons.length > 0) {
      findings.push({
        kind: 'component-effect',
        line: site.line,
        startLine: site.startLine,
        endLine: site.endLine,
        detail: `${reasons.join(', ')} - a .svelte effect only pushes a prop into its companion; move the rest to the companion *.svelte.ts`,
      });
    }
  }

  const code = removeUntracked(site.body);

  if (path.endsWith('.svelte.ts') && ROUTE_PARAMS_READ.test(code)) {
    findings.push({
      kind: 'route-params',
      line: site.line,
      startLine: site.startLine,
      endLine: site.endLine,
      detail:
        'route.params is global: this singleton effect also fires on every other route with that param and never reloads a record it has already loaded - use watchRouteId(PATTERN, load) from $lib/router/watchRouteId.svelte',
    });
  }

  const locals = localNames(code);

  // WHY: a name counts as read back only if it appears more often than it is written: `t = Date.now()` alone is a plain write, `if (!x) x = true` is a
  // read then a write.
  const written = new Map<string, number>();
  for (const m of code.matchAll(/(?<![\w$.])([A-Za-z_$#][\w$]*(?:\.[A-Za-z_$#][\w$]*)*)\s*(?:=(?!=)|\+=|-=|\|\|=|\?\?=|\+\+|--)|(?<![\w$.])([A-Za-z_$#][\w$]*(?:\.[A-Za-z_$#][\w$]*)*)\.(?:push|splice|set|delete|clear|add)\s*\(/g)) {
    const name = m[1] ?? m[2];
    if (!name) continue;
    const root = name.split('.')[0];
    if (name === 'this' || locals.has(root) || OUTSIDE_WORLD_ROOTS.has(root)) continue;
    if (name.includes('.') && DOM_REF.test(root)) continue;
    written.set(name, (written.get(name) ?? 0) + 1);
  }

  const compared = comparedNames(code);
  const guards = new Set([...written.keys()].filter((name) => compared.has(name)));

  // WHY: a guard stops a re-run for the same input, not one caused by a loader that reads the state
  // it then writes (an endless request loop while the server keeps failing), so a guarded effect
  // still needs `untrack(() => load(id))` for a loader-shaped call.
  {
    for (const m of code.matchAll(/(?<![\w$.])(this|[A-Za-z_$#][\w$]*)\.([A-Za-z_$#][\w$]*)\s*\(/g)) {
      const [, receiver, method] = m;
      if (locals.has(receiver)) continue;
      const statefulReceiver = receiver === 'this' || STATEFUL_RECEIVER.test(receiver);
      if (guards.size > 0 ? LOADER_METHOD.test(method) : statefulReceiver || LOADER_METHOD.test(method)) {
        findings.push({ kind: 'untracked-call', line: site.line, startLine: site.startLine, endLine: site.endLine, detail: `${receiver}.${method}()` });
      }
    }
  }

  for (const [name, writes] of written) {
    if (guards.has(name)) continue;
    const escaped = name.replace(/[.$]/g, '\\$&');
    const mentions = code.match(new RegExp(`(?<![\\w$.#])${escaped}(?![\\w$])`, 'g'))?.length ?? 0;
    const leaf = name.split('.').pop()!;
    if (GUARD_FLAG.test(leaf)) {
      findings.push({ kind: 'guard-flag', line: site.line, startLine: site.startLine, endLine: site.endLine, detail: name });
    } else if (mentions > writes) {
      findings.push({ kind: 'self-write', line: site.line, startLine: site.startLine, endLine: site.endLine, detail: name });
    }
  }

  return findings;
}

export function analyseSource(source: string, path = ''): EffectFinding[] {
  return extractEffects(source, path).flatMap((site) => analyseEffect(site, path));
}

// WHY: `changed` null is an untracked file (every line), undefined a file the diff does not mention.
export function findingsOnChangedLines(findings: EffectFinding[], changed: ReadonlySet<number> | null | undefined): EffectFinding[] {
  return findings.filter((f) => touchesLines(changed, f.startLine, f.endLine));
}
