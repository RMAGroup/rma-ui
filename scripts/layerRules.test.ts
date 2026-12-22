/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { analyseLayers, importsOf, resolveSpecifier, tierOf } from './layerRules';

const kinds = (path: string, source: string) => analyseLayers(path, source).map((f) => f.kind);

describe('tierOf', () => {
  test('tierOf_WithEachPackageFolder_ShouldReturnItsTier', () => {
    expect(tierOf('src/lib/components/layout/DataTable.svelte')).toBe('components');
    expect(tierOf('src/lib/views/dataTableCells.ts')).toBe('views');
    expect(tierOf('src/lib/reactiveQueryHandlers/listNarrowing.ts')).toBe('reactiveQueryHandlers');
    expect(tierOf('src/lib/testing/rmaUiForTests.ts')).toBe('testing');
  });
  test('tierOf_WithUtilNavigationAuthStylesOrRoot_ShouldBeBase', () => {
    expect(tierOf('src/lib/util/formatDate.ts')).toBe('base');
    expect(tierOf('src/lib/navigation/tabs.ts')).toBe('base');
    expect(tierOf('src/lib/auth/buttonGate.ts')).toBe('base');
    expect(tierOf('src/lib/rmaUi.ts')).toBe('base');
  });
});

describe('resolveSpecifier', () => {
  test('resolveSpecifier_WithLibAlias_ShouldResolveUnderSrcLib', () => {
    expect(resolveSpecifier('src/lib/views/a.ts', '$lib/util/b')).toBe('src/lib/util/b');
  });
  test('resolveSpecifier_WithRelativePath_ShouldResolveFromTheImporter', () => {
    expect(resolveSpecifier('src/lib/components/layout/A.svelte', '../elements/B.svelte')).toBe('src/lib/components/elements/B.svelte');
  });
  test('resolveSpecifier_WithPackage_ShouldBeNull', () => {
    expect(resolveSpecifier('src/lib/views/x.ts', 'svelte')).toBeNull();
  });
});

describe('importsOf', () => {
  test('importsOf_WithTypeKeywordOrAllTypeNames_ShouldBeTypeOnly', () => {
    const refs = importsOf(`import type { A } from './a';\nimport { type B, type C } from './b';\nimport { D, type E } from './d';`);
    expect(refs.map((r) => r.typeOnly)).toEqual([true, true, false]);
  });
  test('importsOf_WithImportInAComment_ShouldFindNothing', () => {
    expect(importsOf(`// import { x } from '$lib/components/a';`)).toEqual([]);
  });
});

describe('analyseLayers', () => {
  test('analyseLayers_WithComponentImportingDownward_ShouldFindNothing', () => {
    expect(kinds('src/lib/components/layout/A.svelte', `import { f } from '$lib/views/dataTableCells';\nimport { g } from '$lib/util/g';`)).toEqual([]);
  });
  test('analyseLayers_WithUtilImportingAComponentAtRunTime_ShouldFlagUpward', () => {
    expect(kinds('src/lib/util/x.ts', `import { A } from '$lib/components/layout/A.svelte';`)).toEqual(['upward']);
  });
  test('analyseLayers_WithViewImportingAComponentTypeOnly_ShouldFindNothing', () => {
    expect(kinds('src/lib/views/x.ts', `import type { A } from '$lib/components/layout/A.svelte';`)).toEqual([]);
  });
  test('analyseLayers_WithHandlerImportingAView_ShouldFlagUpward', () => {
    expect(kinds('src/lib/reactiveQueryHandlers/h.svelte.ts', `import { v } from '$lib/views/v';`)).toEqual(['upward']);
  });
  test('analyseLayers_WithNonTestImportingTesting_ShouldFlagIt', () => {
    expect(kinds('src/lib/components/A.svelte', `import { x } from '$lib/testing/rmaUiForTests';`)).toEqual(['testing-import']);
  });
  test('analyseLayers_WithRuneModuleInViews_ShouldFlagMisfiled', () => {
    expect(kinds('src/lib/views/v.svelte.ts', '')).toEqual(['misfiled']);
  });
  test('analyseLayers_WithViewFileOutsideViews_ShouldFlagMisfiled', () => {
    expect(kinds('src/lib/util/shipmentView.ts', '')).toEqual(['misfiled']);
  });
  test('analyseLayers_WithFolderThatIsNotALayer_ShouldFlagIt', () => {
    expect(kinds('src/lib/pages/P.svelte', '')).toEqual(['unknown-folder']);
  });
  test('analyseLayers_WithFileOutsideSrcLib_ShouldFindNothing', () => {
    expect(kinds('scripts/x.ts', `import { a } from '$lib/components/a';`)).toEqual([]);
  });
});
