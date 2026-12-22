// INVARIANT(layerRules.test.ts): code is filed by what it is and depends only downward. Findings,
// strict and whole-repo:
//   upward         a file imports, at run time, from a tier above its own
//   testing-import a file other than a test imports from testing/, which holds only test helpers
//   misfiled       a file whose kind does not match its folder: views/ holds only plain .ts with no
//                  runes, and a *View.ts outside views/
//   unknown-folder a folder under src/lib that is not one of the package's layers
// Test files are not read. Type-only imports are exempt from `upward`: they vanish at run time. Tiers, top to bottom:
//   testing > components > views > reactiveQueryHandlers > util, navigation, auth, styles, rmaUi.ts

import { blankJsComments } from './jsComments';

export interface LayerFinding {
  kind: 'upward' | 'testing-import' | 'misfiled' | 'unknown-folder';
  line: number;
  detail: string;
}

export const LIB = 'src/lib/';

export type Tier = 'testing' | 'components' | 'views' | 'reactiveQueryHandlers' | 'base';
const RANK: Record<Tier, number> = { testing: 4, components: 3, views: 2, reactiveQueryHandlers: 1, base: 0 };

const BASE_FOLDERS = ['util', 'navigation', 'auth', 'styles', ''];
const TIER_FOLDERS: readonly string[] = ['testing', 'components', 'views', 'reactiveQueryHandlers'];

export function folderOf(path: string): string | null {
  if (!path.startsWith(LIB)) return null;
  const rest = path.slice(LIB.length);
  const slash = rest.indexOf('/');
  return slash === -1 ? '' : rest.slice(0, slash);
}

export function tierOf(path: string): Tier {
  const folder = folderOf(path) ?? '';
  return TIER_FOLDERS.includes(folder) ? (folder as Tier) : 'base';
}

export function resolveSpecifier(from: string, spec: string): string | null {
  if (spec.startsWith('$lib/')) return LIB + spec.slice('$lib/'.length);
  if (!spec.startsWith('.')) return null;
  const parts = from.split('/').slice(0, -1);
  for (const seg of spec.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg !== '.') parts.push(seg);
  }
  return parts.join('/');
}

interface ImportRef {
  spec: string;
  line: number;
  typeOnly: boolean;
}

const STATIC = /\b(import|export)\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]/g;
const DYNAMIC = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
const SIDE_EFFECT = /\bimport\s+['"]([^'"]+)['"]/g;

const lineOf = (source: string, index: number): number => source.slice(0, index).split('\n').length;

function isTypeOnlyClause(typeKeyword: string | undefined, clause: string): boolean {
  if (typeKeyword) return true;
  const braces = clause.match(/^\{([^}]*)\}$/);
  if (!braces) return false;
  const names = braces[1].split(',').map((n) => n.trim()).filter(Boolean);
  return names.length > 0 && names.every((n) => n.startsWith('type '));
}

export function importsOf(source: string): ImportRef[] {
  const code = blankJsComments(source);
  const refs: ImportRef[] = [];
  for (const m of code.matchAll(STATIC)) {
    refs.push({ spec: m[4], line: lineOf(code, m.index), typeOnly: isTypeOnlyClause(m[2], m[3].trim()) });
  }
  for (const m of code.matchAll(DYNAMIC)) refs.push({ spec: m[1], line: lineOf(code, m.index), typeOnly: false });
  for (const m of code.matchAll(SIDE_EFFECT)) refs.push({ spec: m[1], line: lineOf(code, m.index), typeOnly: false });
  return refs;
}

const isRuneModule = (path: string): boolean => path.endsWith('.svelte.ts');
const isPlainTs = (path: string): boolean => path.endsWith('.ts') && !isRuneModule(path);

export function misfiled(path: string): LayerFinding | null {
  const folder = folderOf(path) ?? '';
  const name = path.slice(LIB.length);
  if (folder === 'views' && !isPlainTs(path)) {
    return { kind: 'misfiled', line: 1, detail: `${name} is not a plain .ts module with no runes` };
  }
  if (/View\.ts$/.test(path) && folder !== 'views') return { kind: 'misfiled', line: 1, detail: `${name} belongs in views/` };
  return null;
}

function unknownFolder(path: string): LayerFinding | null {
  const folder = folderOf(path) ?? '';
  if (TIER_FOLDERS.includes(folder) || BASE_FOLDERS.includes(folder)) return null;
  return { kind: 'unknown-folder', line: 1, detail: `${path.slice(LIB.length)} is in a folder that is not a package layer: add the folder to layerRules.ts or move the file` };
}

export function analyseLayers(path: string, source: string): LayerFinding[] {
  if (!path.startsWith(LIB)) return [];
  const findings: LayerFinding[] = [];
  for (const own of [unknownFolder(path), misfiled(path)]) if (own) findings.push(own);

  const ownTier = tierOf(path);
  for (const ref of importsOf(source)) {
    const target = resolveSpecifier(path, ref.spec);
    if (!target || !target.startsWith(LIB)) continue;
    const targetTier = tierOf(target);
    if (targetTier === 'testing' && ownTier !== 'testing') {
      findings.push({ kind: 'testing-import', line: ref.line, detail: `imports ${ref.spec}: testing/ is for tests only` });
      continue;
    }
    if (!ref.typeOnly && RANK[targetTier] > RANK[ownTier]) {
      findings.push({ kind: 'upward', line: ref.line, detail: `${ownTier} code imports ${ref.spec} (${targetTier}): move the shared part down to its own folder` });
    }
  }
  return findings;
}
