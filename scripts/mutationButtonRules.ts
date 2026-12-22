// INVARIANT(mutationButtonRules.test.ts): Button's Props type forces `operationName` or `ungated`;
// this ratchet checks what the type cannot see. A Button with `operationName` or
// `disabledWhenReadOnly` (not `={false}`) needs a `disabled=` (the orchestrator's `canX`); one with
// `operationName` also needs `disabledWhenReadOnly`, so it stays visible but disabled while Shipping
// is read-only; and `ungated` with `disabledWhenReadOnly` is a mutation it does not name. A button
// with nothing to gate takes, on the line above, with a required reason:
//   <!-- mutation-button: reviewed - <why there is no input or state to gate> -->
// `{...}` contents are removed before attribute names are read; a spread may supply `disabled`.
// Detail: building-forms ("Disabled until ready") and reviewing-code ("Mutation Buttons") skills.

import { maskNonMarkup, maskStrings, tagEnd } from './nativeControlRules';
import { touchesLines } from './ratchetRules';

export const MARKER_FORMAT = '<!-- mutation-button: reviewed - <why there is no input or state to gate> -->';

const MARKER_OPEN = /^\s*<!--\s*mutation-button:\s*reviewed\b/;
const MARKER_WITH_REASON = /^\s*<!--\s*mutation-button:\s*reviewed\s*[-–—]\s*\S.*-->\s*$/;

function markerOn(line: string | undefined): 'reason' | 'bare' | null {
  if (line === undefined || !MARKER_OPEN.test(line)) return null;
  return MARKER_WITH_REASON.test(line) ? 'reason' : 'bare';
}

export interface MutationButton {
  line: number;
  endLine: number;
  hasDisabled: boolean;
  hasReadOnlyGate: boolean;
  namesMutation: boolean;
  marker: 'reason' | 'bare' | null;
  ungated: boolean;
}

export interface MutationButtonFinding {
  line: number;
  endLine: number;
  bareMarker: boolean;
  ungatedMutation: boolean;
  missingReadOnly: boolean;
}

export interface MutationButtonCounts {
  mutationButtons: number;
  ungated: number;
  ungatedMutations: number;
  reviewed: number;
}

export function isCheckedPath(path: string): boolean {
  const p = path.replace(/\\/g, '/');
  return p.startsWith('src/') && p.endsWith('.svelte');
}

function stripBraces(tag: string): string {
  let out = '';
  let depth = 0;
  for (const ch of tag) {
    if (ch === '{') {
      if (depth === 0) out += ch;
      depth++;
    } else if (ch === '}') {
      depth = Math.max(0, depth - 1);
      if (depth === 0) out += ch;
    } else if (depth === 0) {
      out += ch;
    }
  }
  return out;
}

export function extractMutationButtons(source: string): MutationButton[] {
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

  const found: MutationButton[] = [];
  for (const m of code.matchAll(/<Button(?![\w:.-])/g)) {
    const afterName = m.index + m[0].length;
    const opening = tagEnd(code, afterName);
    const stripped = stripBraces(code.slice(afterName, opening.end));

    const rawTag = code.slice(afterName, opening.end);

    // WHY: whole attribute names only, so `disabledWhenReadOnly` is never read as `disabled`.
    const readOnlyGate =
      /(?:^|\s)disabledWhenReadOnly(?=[\s=/>]|$)/.test(stripped) &&
      !/(?:^|\s)disabledWhenReadOnly\s*=\s*\{\s*false\s*\}/.test(rawTag);
    const roleGate = /(?:^|\s)operationName(?=[\s=/>]|$)/.test(stripped);
    const ungated = /(?:^|\s)ungated(?=[\s=/>]|$)/.test(stripped);
    if (!readOnlyGate && !roleGate) continue;

    const hasDisabled =
      /(?:^|\s)disabled(?=[\s=/>]|$)/.test(stripped) || /\{\s*disabled\s*\}/.test(rawTag) || /\{\s*\.\.\./.test(rawTag);
    const line = lineAt(m.index);
    found.push({
      line,
      endLine: lineAt(Math.max(m.index, opening.end - 1)),
      hasDisabled,
      hasReadOnlyGate: readOnlyGate,
      namesMutation: roleGate,
      marker: markerOn(sourceLines[line - 2]),
      ungated: ungated && readOnlyGate,
    });
  }
  return found;
}

// WHY: a button is reported when any line of its opening tag or its marker line changed (null
// `changed` means every line): touching a button with no `disabled=` means giving it one.
export function findMutationButtons(path: string, source: string, changed?: ReadonlySet<number> | null): MutationButtonFinding[] {
  if (!isCheckedPath(path)) return [];
  const findings: MutationButtonFinding[] = [];
  for (const b of extractMutationButtons(source)) {
    const touched = !changed || touchesLines(changed, b.marker ? b.line - 1 : b.line, b.endLine);
    if (!touched) continue;
    const at = { line: b.line, endLine: b.endLine };
    if (b.ungated) {
      findings.push({ ...at, bareMarker: false, ungatedMutation: true, missingReadOnly: false });
      continue;
    }
    if (b.marker === 'reason') continue;
    if (!b.hasDisabled) findings.push({ ...at, bareMarker: b.marker === 'bare', ungatedMutation: false, missingReadOnly: false });
    else if (b.namesMutation && !b.hasReadOnlyGate) findings.push({ ...at, bareMarker: b.marker === 'bare', ungatedMutation: false, missingReadOnly: true });
  }
  return findings;
}

export function countMutationButtons(path: string, source: string): MutationButtonCounts {
  const counts: MutationButtonCounts = { mutationButtons: 0, ungated: 0, ungatedMutations: 0, reviewed: 0 };
  if (!isCheckedPath(path)) return counts;
  for (const b of extractMutationButtons(source)) {
    counts.mutationButtons++;
    if (b.ungated) counts.ungatedMutations++;
    if (b.hasDisabled) continue;
    if (b.marker === 'reason') counts.reviewed++;
    else counts.ungated++;
  }
  return counts;
}
