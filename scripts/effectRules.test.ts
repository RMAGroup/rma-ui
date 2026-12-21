/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { analyseSource, extractEffects, findingsOnChangedLines, removeUntracked } from './effectRules';

const kinds = (source: string, path = '') => analyseSource(source, path).map((f) => `${f.kind}:${f.detail}`);
const kindsOnly = (source: string, path: string) => analyseSource(source, path).map((f) => f.kind);

describe('extractEffects', () => {
  test('extractEffects_WithEffectAndEffectPre_ShouldReturnBothBodiesWithLineNumbers', () => {
    const source = `let a = 1;\n$effect(() => {\n  a;\n});\n$effect.pre(() => { a; });`;
    const sites = extractEffects(source);
    expect(sites.map((s) => s.line)).toEqual([2, 5]);
    expect(sites[0].body.trim()).toBe('a;');
  });

  test('extractEffects_WithExpressionBodiedEffect_ShouldReadTheExpressionAsTheBody', () => {
    const sites = extractEffects(`$effect(() => h.setItems(items));`);
    expect(sites).toHaveLength(1);
    expect(sites[0].body.trim()).toBe('h.setItems(items)');
    expect(kinds(`$effect(() => itemsOrchestrator.execute(id));`)).toEqual(['untracked-call:itemsOrchestrator.execute()']);
  });

  test('extractEffects_WithReviewedMarkerOnLineAbove_ShouldOptTheEffectOut', () => {
    const source = `// effect: reviewed - status is only read after the call resolves\n$effect(() => { orchestrator.execute(); });`;
    expect(extractEffects(source)[0].reviewed).toBe(true);
    expect(analyseSource(source)).toEqual([]);
  });

  test('extractEffects_WithReviewedMarkerWithoutReason_ShouldOptNothingOut', () => {
    for (const bare of ['// effect: reviewed', '// effect: reviewed -', '// effect: reviewed - ']) {
      const source = `${bare}\n$effect(() => { orchestrator.execute(); });`;
      expect(extractEffects(source)[0].reviewed).toBe(false);
      expect(kinds(source)).toEqual(['untracked-call:orchestrator.execute()']);
    }
  });

  test('extractEffects_WithEffectRoot_ShouldAnalyseOnlyTheInnerEffect', () => {
    const source = `$effect.root(() => {\n  $effect(() => { this.load(); });\n});`;
    expect(extractEffects(source)).toHaveLength(1);
    expect(kinds(source)).toEqual(['untracked-call:this.load()']);
  });

  test('extractEffects_WithEffectInCommentOrString_ShouldReturnNoSite', () => {
    expect(extractEffects(`// $effect(() => { this.load(); })\nconst s = '$effect(() => {}';`)).toEqual([]);
  });

  test('extractEffects_WithBraceInsideString_ShouldNotEndTheBodyEarly', () => {
    const source = `$effect(() => {\n  const s = '}';\n  this.load();\n});`;
    expect(kinds(source)).toEqual(['untracked-call:this.load()']);
  });

  test('extractEffects_WithSvelteFile_ShouldReadOnlyScriptAndKeepFileLineNumbers', () => {
    const source = `<p>don't $effect(() => { x.execute(); })</p>\n<script lang="ts">\n  $effect(() => { this.load(); });\n</script>`;
    const sites = extractEffects(source, 'src/lib/pages/A.svelte');
    expect(sites.map((s) => s.line)).toEqual([3]);
  });
});

describe('removeUntracked', () => {
  test('removeUntracked_WithNestedParentheses_ShouldBlankTheWholeUntrackCallKeepingLength', () => {
    const body = `const x = dep;\nuntrack(() => orchestrator.load(f(x), (y) => y));\nafter();`;
    const out = removeUntracked(body);
    expect(out).not.toContain('orchestrator');
    expect(out).toContain('after();');
    expect(out.length).toBe(body.length);
  });
});

describe('analyseSource', () => {
  test('analyseSource_WithCallInsideTeardown_ShouldNotReportUntrackedCall', () => {
    const source = `$effect(() => {\n  untrack(() => tiles.subscribe());\n  return () => { tiles.dispose(); };\n});`;
    expect(kinds(source)).toEqual([]);
    expect(kinds(`$effect(() => {\n  untrack(() => handler.startAutoRefresh());\n  return () => handler.stopAutoRefresh();\n});`)).toEqual([]);
  });

  test('analyseSource_WithOrchestratorCallOutsideUntrack_ShouldReportUntrackedCall', () => {
    expect(kinds(`$effect(() => { itemsOrchestrator.execute(id); });`)).toEqual(['untracked-call:itemsOrchestrator.execute()']);
  });

  test('analyseSource_WithLoaderShapedMethodOnAnyReceiver_ShouldReportUntrackedCall', () => {
    expect(kinds(`$effect(() => { query.execute(); });`)).toEqual(['untracked-call:query.execute()']);
    expect(kinds(`$effect(() => { tiles.subscribe(); });`)).toEqual(['untracked-call:tiles.subscribe()']);
  });

  test('analyseSource_WithOrchestratorCallInsideUntrack_ShouldNotReportUntrackedCall', () => {
    const source = `$effect(() => {\n  const id = props.id;\n  untrack(() => itemsOrchestrator.execute(id));\n});`;
    expect(kinds(source)).toEqual([]);
  });

  test('analyseSource_WithCallOnLocalVariable_ShouldNotReportUntrackedCall', () => {
    expect(kinds(`$effect(() => { const el = node; el.execute(); });`)).toEqual([]);
  });

  test('analyseSource_WithPlainPropPushToCompanion_ShouldNotReportUntrackedCall', () => {
    expect(kinds(`$effect(() => { h.setItems(items); });`)).toEqual([]);
    expect(kinds(`$effect(() => { o.setShipment(shipmentId, initialCode); });`)).toEqual([]);
  });

  test('analyseSource_WithOutsideWorldCall_ShouldNotReportUntrackedCall', () => {
    expect(kinds(`$effect(() => { document.title = title; localStorage.setItem(k, v); });`)).toEqual([]);
  });
});

describe('analyseSource', () => {
  test('analyseSource_WithReadAndWriteOfSameVariable_ShouldReportSelfWrite', () => {
    expect(kinds(`$effect(() => { count = count + 1; });`)).toEqual(['self-write:count']);
    expect(kinds(`$effect(() => { if (!flag) flag = true; });`)).toEqual(['self-write:flag']);
  });

  test('analyseSource_WithPlainWriteAndNoReadBack_ShouldNotReportSelfWrite', () => {
    expect(kinds(`$effect(() => { const id = setInterval(() => { now = Date.now(); }, 1000); return () => clearInterval(id); });`)).toEqual([]);
    expect(kinds(`$effect(() => { if (storageKey) value = localStorage.getItem(storageKey); });`)).toEqual([]);
  });

  test('analyseSource_WithWriteToBoundElementProperty_ShouldNotReportSelfWrite', () => {
    expect(kinds(`$effect(() => { selectAllInput.indeterminate = some && !all; });`)).toEqual([]);
  });

  test('analyseSource_WithPrivateClassFieldReadAndWritten_ShouldReportSelfWrite', () => {
    expect(kinds(`$effect(() => { if (!this.#arrived) { if (p === this.#path) this.#arrived = true; } });`)).toEqual(['self-write:this.#arrived']);
  });

  test('analyseSource_WithSelfWriteOnlyInStringsOrComments_ShouldNotReportSelfWrite', () => {
    expect(kinds(`$effect(() => { // count = count\n  log('count = count'); });`)).toEqual([]);
  });
});

describe('analyseSource', () => {
  test('analyseSource_WithInitializedFlagWritten_ShouldReportGuardFlagNotSelfWrite', () => {
    expect(kinds(`$effect(() => { if (show && !initialized) { initialized = true; } });`)).toEqual(['guard-flag:initialized']);
  });

  test('analyseSource_WithPrevNameWrittenWithoutComparison_ShouldReportGuardFlag', () => {
    expect(kinds(`$effect(() => { prevShow = show; });`)).toEqual(['guard-flag:prevShow']);
  });
});

describe('analyseSource', () => {
  test('analyseSource_WithIdentityGuardComparedAndAssigned_ShouldReportNothing', () => {
    const source = `$effect(() => {\n  if (Number.isFinite(id) && id > 0 && id !== loadedId) {\n    loadedId = id;\n    untrack(() => void h.execute(id));\n  }\n});`;
    expect(kinds(source)).toEqual([]);
  });

  test('analyseSource_WithLoaderCalledOutsideUntrackInGuardedEffect_ShouldStillReportUntrackedCall', () => {
    const source = `$effect(() => {\n  if (id !== this.loadedId) {\n    this.loadedId = id;\n    void this.load(id);\n  }\n});`;
    expect(kinds(source)).toEqual(['untracked-call:this.load()']);
    expect(kinds(`$effect(() => { if (id !== loadedId) { loadedId = id; h.execute(id); } });`)).toEqual(['untracked-call:h.execute()']);
    expect(kinds(`$effect(() => { if (id !== loadedId) { loadedId = id; h.open(id); } });`)).toEqual([]);
  });

  test('analyseSource_WithIdentityGuardOnClassFieldOrMember_ShouldReportNothing', () => {
    const field = `$effect(() => {\n  const id = Number(pending.id);\n  if (id !== this.loadedId) {\n    this.loadedId = id;\n    untrack(() => void this.execute(id));\n  }\n});`;
    expect(kinds(field)).toEqual([]);
    const key = `$effect(() => { if (entry.key !== loadedKey) { loadedKey = entry.key; untrack(() => entry.handler.execute()); } });`;
    expect(kinds(key)).toEqual([]);
  });

  test('analyseSource_WithPrevNameComparedAndAssigned_ShouldNotReportGuardFlag', () => {
    expect(kinds(`$effect(() => { if (show !== prevShow) { prevShow = show; } });`)).toEqual([]);
  });

  test('analyseSource_WithComparisonToLiteral_ShouldNotTreatItAsIdentityGuard', () => {
    expect(kinds(`$effect(() => { if (this.timer !== null) this.timer = null; this.execute(); });`)).toEqual([
      'untracked-call:this.execute()',
      'self-write:this.timer',
    ]);
    expect(kinds(`$effect(() => { if (name !== '') name = trim(name); });`)).toEqual(['self-write:name']);
  });

  test('analyseSource_WithComparisonButNoAssignment_ShouldStillReportUntrackedCall', () => {
    expect(kinds(`$effect(() => { if (id !== loadedId) { h.execute(id); } });`)).toEqual(['untracked-call:h.execute()']);
  });
});

describe('analyseSource', () => {
  const COMPANION = 'src/lib/pages/shipment-detail/shipmentDetailOrchestrator.svelte.ts';
  const oldShape = `$effect(() => {\n  const id = Number(route.params.id);\n  if (Number.isFinite(id) && id > 0 && id !== this.loadedId) {\n    this.loadedId = id;\n    untrack(() => void this.execute(id));\n  }\n});`;

  test('analyseSource_WithLoadedIdAndRouteParamsInCompanion_ShouldReportRouteParams', () => {
    expect(kindsOnly(oldShape, COMPANION)).toEqual(['route-params']);
    const [f] = analyseSource(oldShape, COMPANION);
    expect(f.detail).toContain('watchRouteId');
  });

  test('analyseSource_WithAnyRouteParamsReadInCompanion_ShouldReportRouteParams', () => {
    for (const read of ['route.params.documentVersionId', 'route.params?.id', 'route.params']) {
      expect(kindsOnly(`$effect(() => { void ${read}; });`, COMPANION)).toEqual(['route-params']);
    }
  });

  test('analyseSource_WithPathnameReadOrDerivedParamsInCompanion_ShouldNotReportRouteParams', () => {
    expect(kindsOnly(`$effect(() => { const m = route.pathname.match(RE); void m; });`, COMPANION)).toEqual([]);
    expect(kindsOnly(`const base = $derived(route.params.id);`, COMPANION)).toEqual([]);
  });

  test('analyseSource_WithRouteParamsReadInsideUntrack_ShouldNotReportRouteParams', () => {
    expect(kindsOnly(`$effect(() => { void route.pathname; untrack(() => route.params.id); });`, COMPANION)).toEqual([]);
  });

  test('analyseSource_WithRouteParamsOutsideSvelteTsCompanion_ShouldNotReportRouteParams', () => {
    expect(kindsOnly(oldShape, 'src/lib/x.ts')).not.toContain('route-params');
    expect(kindsOnly(`<script lang="ts">\n${oldShape}\n</script>`, 'src/lib/pages/A.svelte')).not.toContain('route-params');
  });

  test('analyseSource_WithReviewedMarkerOnRouteParamsCompanion_ShouldReportNothing', () => {
    expect(analyseSource(`// effect: reviewed - the param name is unique to one route\n${oldShape}`, COMPANION)).toEqual([]);
  });
});

describe('analyseSource', () => {
  const PAGE = 'src/lib/pages/shipment-detail/ShipmentDetailPage.svelte';
  const inScript = (body: string) => `<script lang="ts">\n  ${body}\n</script>\n<p>x</p>`;

  test('analyseSource_WithPropPushedIntoCompanionInComponent_ShouldNotReportComponentEffect', () => {
    expect(kinds(inScript(`$effect(() => { o.setShipment(shipmentId, initialCode); });`), PAGE)).toEqual([]);
    expect(kinds(inScript(`$effect(() => { preview.setContent(content); });`), PAGE)).toEqual([]);
  });

  test('analyseSource_WithGuardedRouteWiringInPage_ShouldReportComponentEffect', () => {
    const body = `$effect(() => {\n    if (id !== loadedId) {\n      loadedId = id;\n      untrack(() => void h.execute(id));\n    }\n  });`;
    const [f] = analyseSource(inScript(body), PAGE);
    expect(f.kind).toBe('component-effect');
    expect(f.detail).toContain('branch, assignment');
    expect(analyseSource(inScript(body), PAGE)).toHaveLength(1);
  });

  test('analyseSource_WithEachComponentEffectShape_ShouldNameItInTheDetail', () => {
    const detail = (body: string) => analyseSource(inScript(`$effect(() => { ${body} });`), PAGE)[0]?.detail ?? '';
    expect(detail('if (a) h.go();')).toContain('branch');
    expect(detail('x = 1;')).toContain('assignment');
    expect(detail('h.go(route.pathname);')).toContain('route read');
    expect(detail('window.addEventListener("x", f);')).toContain('outside-world call');
    expect(detail('const id = setInterval(f, 1); return () => clearInterval(id);')).toContain('teardown/return');
  });

  test('analyseSource_WithCompanionOrPlainTsFile_ShouldNotReportComponentEffect', () => {
    const body = `$effect(() => { if (a) { b = 1; } });`;
    expect(kindsOnly(body, 'src/lib/pages/shipment-detail/shipmentDetailOrchestrator.svelte.ts')).not.toContain('component-effect');
    expect(kindsOnly(body, 'src/lib/x.ts')).not.toContain('component-effect');
  });

  test('analyseSource_WithElementsPrimitiveOrLayoutWidget_ShouldExemptOnlyThePrimitive', () => {
    const body = inScript(`$effect(() => { if (!show) return; window.addEventListener('click', f); return () => window.removeEventListener('click', f); });`);
    expect(kindsOnly(body, 'src/lib/components/elements/Tooltip.svelte')).not.toContain('component-effect');
    expect(kindsOnly(body, 'src/lib/components/layout/SlideoutPanel.svelte')).toContain('component-effect');
    expect(kindsOnly(body, 'src/lib/components/header-and-nav/Nav.svelte')).toContain('component-effect');
  });

  test('analyseSource_WithReviewedMarkerOnLayoutWidget_ShouldReportNothing', () => {
    const body = inScript(`// effect: reviewed - generic primitive, sort state is presentational\n  $effect(() => { if (!show) return; x = 1; });`);
    expect(analyseSource(body, 'src/lib/components/layout/DataTable.svelte')).toEqual([]);
  });

  test('analyseSource_WithReviewedMarkerOnComponentEffect_ShouldReportNothing', () => {
    const body = inScript(`// effect: reviewed - timer ticks a label, owns no state another effect reads\n  $effect(() => { now = Date.now(); });`);
    expect(analyseSource(body, PAGE)).toEqual([]);
  });
});

const spanSource = ['let a;', '$effect(() => {', '  a = a + 1;', '});', 'let b;', '$effect(() => { h.setItems(items); });'].join('\n');

test('extractEffects_WithSingleAndMultiLineEffects_ShouldReturnTheLinesEachSpans', () => {
  expect(extractEffects(spanSource).map((s) => [s.line, s.endLine])).toEqual([
    [2, 4],
    [6, 6],
  ]);
});

describe('findingsOnChangedLines', () => {
  test('findingsOnChangedLines_WhenAnyLineOfTheEffectChanged_ShouldReturnTheFinding', () => {
    const findings = analyseSource(spanSource);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ kind: 'self-write', line: 2, endLine: 4 });
    expect(findingsOnChangedLines(findings, new Set([2]))).toHaveLength(1);
    expect(findingsOnChangedLines(findings, new Set([3]))).toHaveLength(1);
    expect(findingsOnChangedLines(findings, new Set([4]))).toHaveLength(1);
  });

  test('findingsOnChangedLines_WhenOnlyOtherLinesChanged_ShouldReturnNothing', () => {
    const findings = analyseSource(spanSource);
    expect(findingsOnChangedLines(findings, new Set([1, 5, 6]))).toEqual([]);
    expect(findingsOnChangedLines(findings, undefined)).toEqual([]);
    expect(findingsOnChangedLines(findings, new Set())).toEqual([]);
  });

  test('findingsOnChangedLines_WhenFileIsUntracked_ShouldReturnEveryFinding', () => {
    expect(findingsOnChangedLines(analyseSource(spanSource), null)).toHaveLength(1);
  });

  test('findingsOnChangedLines_WithReviewedEffect_ShouldReturnNothing', () => {
    const reviewed = ['// effect: reviewed - a plain counter, no other effect reads it', '$effect(() => { a = a + 1; });'].join('\n');
    expect(findingsOnChangedLines(analyseSource(reviewed), new Set([1, 2]))).toEqual([]);
  });

  test('findingsOnChangedLines_WhenReviewedMarkerEditedToBare_ShouldReturnTheFinding', () => {
    // 1 // effect: reviewed - a plain counter           <- edited to "// effect: reviewed"
    // 2 $effect(() => { a = a + 1; });
    const bare = ['// effect: reviewed', '$effect(() => { a = a + 1; });'].join('\n');
    const findings = analyseSource(bare);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ line: 2, startLine: 1 });
    expect(findingsOnChangedLines(findings, new Set([1]))).toHaveLength(1);
    expect(findingsOnChangedLines(findings, new Set([3]))).toEqual([]);
    expect(extractEffects(bare)[0].startLine).toBe(1);
  });

  test('findingsOnChangedLines_WhenUnrelatedCommentAboveChanged_ShouldStartAtTheEffectAndReturnNothing', () => {
    const plain = ['// the counter', '$effect(() => { a = a + 1; });'].join('\n');
    const [f] = analyseSource(plain);
    expect(f).toMatchObject({ line: 2, startLine: 2 });
    expect(findingsOnChangedLines([f], new Set([1]))).toEqual([]);
  });

  test('findingsOnChangedLines_WhenLineInsideEffectDeleted_ShouldReturnTheFinding', () => {
    expect(findingsOnChangedLines(analyseSource(spanSource), new Set([3, 4]))).toHaveLength(1);
  });
});
