/**
 * INVARIANT(personNameRules.test.ts): every person's name opens the person slideout, so it is
 * rendered through `<PersonName id name />` or a column typed `person:` / `people:`. Strict and
 * whole-repo: an exception in personNameExceptions.ts carries a reason, and one that matches nothing
 * fails. The rules are line- or object-local heuristics with no type information, a safety net and
 * not a proof; add a field name to the lists when a new person field appears. XLSX export columns
 * use `header:`, so they are outside the rule by construction.
 */

export type PersonNameRule = 'link' | 'column' | 'text';

export interface PersonNameFinding {
  file: string;
  line: number;
  rule: PersonNameRule;
  detail: string;
}

export interface PersonNameException {
  file: string;
  match: string;
  rule: PersonNameRule;
  kind: 'header' | 'picker' | 'route-pattern' | 'own-action' | 'identifier' | 'filter-label' | 'rendered-by-cell' | 'no-person';
  reason: string;
}

export const PERSON_COLUMN_KEYS = new Set([
  'createdBy',
  'createdByName',
  'requestedBy',
  'requestedByName',
  'authorisedBy',
  'authorizedBy',
  'vendorAuthoriser',
  'companyAuthoriser',
  'uploadedBy',
  'changedBy',
  'changedByName',
  'downloadedBy',
  'lostBy',
  'sweptBy',
  'approvedBy',
  'lastChangedBy',
  'recipients',
  'vendorAuthorizers',
  'companyAuthorizers',
]);

export const PERSON_TEXT_FIELDS = [
  'requestedBy',
  'uploadedBy',
  'requestedByName',
  'createdByName',
  'createdBy',
  'uploadedByName',
  'changedBy',
  'changedByName',
  'downloadedBy',
  'lostBy',
  'sweptBy',
  'authorisedBy',
  'vendorAuthoriserName',
  'companyAuthoriserName',
  'approvedBy',
  'deactivatedBy',
];

const isCommentLine = (line: string): boolean => /^\s*(\/\/|\*|\/\*|<!--)/.test(line);

function templateOf(source: string): { text: string; firstLine: number } {
  const end = source.lastIndexOf('</script>');
  const start = end === -1 ? 0 : end + '</script>'.length;
  const before = source.slice(0, start);
  const text = source.slice(start).replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '));
  return { text, firstLine: before.split('\n').length };
}

function enclosingObject(source: string, at: number): string | null {
  let depth = 0;
  let start = -1;
  for (let i = at; i >= 0; i--) {
    const c = source[i];
    if (c === '}') depth++;
    else if (c === '{') {
      if (depth === 0) {
        start = i;
        break;
      }
      depth--;
    }
  }
  if (start === -1) return null;
  depth = 0;
  for (let i = start; i < source.length; i++) {
    const c = source[i];
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  return null;
}

const lineOf = (source: string, index: number): number => source.slice(0, index).split('\n').length;

export function findPersonNameFindings(file: string, source: string): PersonNameFinding[] {
  const found: PersonNameFinding[] = [];

  source.split('\n').forEach((line, i) => {
    if (isCommentLine(line)) return;
    if (/['"`]\/users\/:id['"`]/.test(line)) {
      found.push({ file, line: i + 1, rule: 'link', detail: line.trim() });
    }
  });

  for (const m of source.matchAll(/\bkey:\s*'(\w+)'/g)) {
    const key = m[1];
    if (!PERSON_COLUMN_KEYS.has(key)) continue;
    const at = m.index ?? 0;
    const lineStart = source.lastIndexOf('\n', at) + 1;
    if (isCommentLine(source.slice(lineStart, source.indexOf('\n', at) === -1 ? undefined : source.indexOf('\n', at)))) continue;
    const obj = enclosingObject(source, at);
    if (!obj || !/\blabel:/.test(obj) || /\bheader:/.test(obj)) continue;
    if (/\b(person|people)\s*:/.test(obj)) continue;
    found.push({ file, line: lineOf(source, at), rule: 'column', detail: key });
  }

  if (file.endsWith('.svelte')) {
    const { text, firstLine } = templateOf(source);
    const names = PERSON_TEXT_FIELDS.join('|');
    const expr = new RegExp(`\\{[^{}]*\\.(?:${names})\\b[^{}]*\\}`);
    text.split('\n').forEach((line, i) => {
      if (!expr.test(line)) return;
      if (line.includes('<PersonName') || /\bperson\s*:/.test(line)) return;
      found.push({ file, line: firstLine + i, rule: 'text', detail: line.trim() });
    });
  }
  return found;
}

export interface PersonNameResult {
  failing: PersonNameFinding[];
  used: PersonNameException[];
  stale: PersonNameException[];
}

export function applyExceptions(
  findings: PersonNameFinding[],
  exceptions: readonly PersonNameException[],
): PersonNameResult {
  const used = new Set<PersonNameException>();
  const failing = findings.filter((f) => {
    const e = exceptions.find((x) => x.file === f.file && x.rule === f.rule && f.detail.includes(x.match));
    if (!e) return true;
    used.add(e);
    return false;
  });
  return { failing, used: [...used], stale: exceptions.filter((e) => !used.has(e)) };
}

export function isCheckedPath(path: string): boolean {
  return (
    path.startsWith('src/') &&
    (path.endsWith('.svelte') || path.endsWith('.ts')) &&
    !/\.test(\.\w+)?\.ts$/.test(path) &&
    !path.startsWith('src/lib/gql/') &&
    !path.startsWith('src/lib/auth/generated/') &&
    !path.startsWith('src/lib/generated/')
  );
}

