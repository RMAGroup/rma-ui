/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { analyseSource } from './effectRules';
import { isCheckedPath } from './nativeControlRules';
import {
  isPrimitivePath,
  noBaseOutcome,
  parseChangedLines,
  PRIMITIVE_DIR,
  resolveBase,
  touchesLines,
  type BaseLookups,
} from './ratchetRules';

describe('isPrimitivePath', () => {
  test('isPrimitivePath_WithPathsInAndOutsideElements_ShouldTreatOnlyElementsAsPrimitive', () => {
    expect(PRIMITIVE_DIR).toBe('src/lib/components/elements/');
    expect(isPrimitivePath('src/lib/components/elements/Button.svelte')).toBe(true);
    expect(isPrimitivePath('src/lib/components/layout/Tabs.svelte')).toBe(false);
    expect(isPrimitivePath('src/lib/components/shared/OpenRecordLink.svelte')).toBe(false);
  });

  test('isPrimitivePath_WithNativeControlAndEffectRules_ShouldExemptExactlyTheSamePaths', () => {
    const effect = 'let a;\n$effect(() => { if (a) { a = 1; } });';
    const effectFlagged = (path: string) =>
      analyseSource(`<script lang="ts">\n${effect}\n</script>`, path).some((f) => f.kind === 'component-effect');
    for (const path of [
      'src/lib/components/elements/Tooltip.svelte',
      'src/lib/components/layout/SlideoutPanel.svelte',
      'src/lib/components/shared/OpenRecordLink.svelte',
      'src/lib/pages/auth/SignInPage.svelte',
    ]) {
      expect(isCheckedPath(path)).toBe(!isPrimitivePath(path));
      expect(effectFlagged(path)).toBe(!isPrimitivePath(path));
    }
  });
});

describe('parseChangedLines', () => {
  const diff = [
    'diff --git a/src/a.svelte b/src/a.svelte',
    '--- a/src/a.svelte',
    '+++ b/src/a.svelte',
    '@@ -3 +3 @@',
    '-old',
    '+new',
    '@@ -10,0 +11,3 @@',
    '+x',
    '+y',
    '+z',
    '@@ -20,2 +23,0 @@',
    '-gone',
    '-gone',
    'diff --git a/src/b.svelte b/src/b.svelte',
    'deleted file mode 100644',
    '--- a/src/b.svelte',
    '+++ /dev/null',
    '@@ -1,2 +0,0 @@',
    '-a',
    '-b',
  ].join('\n');

  test('parseChangedLines_WithModifiedLineAndAddedRange_ShouldIncludeEveryLine', () => {
    const changed = parseChangedLines(diff).get('src/a.svelte') ?? new Set();
    expect(changed.has(3)).toBe(true);
    expect([11, 12, 13].every((n) => changed.has(n))).toBe(true);
  });

  test('parseChangedLines_WithDeletionOnlyHunk_ShouldMarkTheTwoLinesAroundIt', () => {
    const changed = parseChangedLines(diff).get('src/a.svelte') ?? new Set();
    expect([...changed].sort((a, b) => a - b)).toEqual([3, 11, 12, 13, 23, 24]);
  });

  test('parseChangedLines_WithDeletionAtTopOfFile_ShouldMarkLineOneOnly', () => {
    const top = ['+++ b/src/c.svelte', '@@ -1,2 +0,0 @@', '-a', '-b'].join('\n');
    expect([...(parseChangedLines(top).get('src/c.svelte') ?? [])]).toEqual([1]);
  });

  test('parseChangedLines_WithTouchDeletionsFalse_ShouldMarkOnlyAddedAndModifiedLines', () => {
    const changed = parseChangedLines(diff, false).get('src/a.svelte') ?? new Set();
    expect([...changed].sort((a, b) => a - b)).toEqual([3, 11, 12, 13]);
    const top = ['+++ b/src/c.svelte', '@@ -1,2 +0,0 @@', '-a', '-b'].join('\n');
    expect(parseChangedLines(top, false).get('src/c.svelte')).toEqual(new Set());
  });

  test('parseChangedLines_WithAttributeDeletedInsideElement_ShouldTouchTheElement', () => {
    // WHY: the new file reads <button (1) class="x" (2) > (3); type="button" was deleted between
    // lines 1 and 2, so git reports "+1,0".
    const deletion = ['+++ b/src/d.svelte', '@@ -2 +1,0 @@', '-  type="button"'].join('\n');
    const changed = parseChangedLines(deletion).get('src/d.svelte');
    expect(touchesLines(changed, 1, 3)).toBe(true);
    expect(touchesLines(changed, 4, 8)).toBe(false);
  });

  test('parseChangedLines_WithDeletedFile_ShouldNotReportIt', () => {
    expect(parseChangedLines(diff).has('src/b.svelte')).toBe(false);
  });

  test('parseChangedLines_WithTrailingTabOnPath_ShouldCleanThePath', () => {
    const spaced = ['+++ b/src/a b.svelte\t', '@@ -1 +1 @@'].join('\n');
    expect(parseChangedLines(spaced).has('src/a b.svelte')).toBe(true);
  });
});

describe('touchesLines', () => {
  test('touchesLines_WithNullForUntrackedFile_ShouldReturnTrue', () => {
    expect(touchesLines(null, 1, 1)).toBe(true);
  });

  test('touchesLines_WithUndefinedForUnmentionedFile_ShouldReturnFalse', () => {
    expect(touchesLines(undefined, 1, 99)).toBe(false);
  });

  test('touchesLines_WithSet_ShouldReturnTrueOnlyWhenAnyLineOfTheSpanIsInIt', () => {
    expect(touchesLines(new Set([5]), 3, 7)).toBe(true);
    expect(touchesLines(new Set([5]), 6, 7)).toBe(false);
    expect(touchesLines(new Set([5]), 5, 5)).toBe(true);
  });
});

describe('resolveBase', () => {
  const HEAD = 'a'.repeat(40);
  const PARENT = 'b'.repeat(40);
  const ENV_SHA = 'c'.repeat(40);
  const MAIN_MB = 'd'.repeat(40);
  const STALE_MB = 'e'.repeat(40);

  // WHY: `mergeBases` is keyed by the ref alone because every lookup is against HEAD.
  function repo(refs: Record<string, string>, mergeBases: Record<string, string> = {}) {
    const mergeBaseCalls: string[] = [];
    const lookups: BaseLookups = {
      commit: (ref) => refs[ref] ?? null,
      mergeBase: (a, b) => {
        mergeBaseCalls.push(`${a}..${b}`);
        return mergeBases[b] ?? null;
      },
    };
    return { lookups, mergeBaseCalls };
  }

  test('resolveBase_WithEnvBaseNamingACommit_ShouldUseTheEnvBase', () => {
    const { lookups } = repo({ HEAD, [ENV_SHA]: ENV_SHA, 'origin/main': MAIN_MB, 'HEAD~1': PARENT }, { 'origin/main': MAIN_MB });
    expect(resolveBase(lookups, ENV_SHA)).toEqual({ sha: ENV_SHA, how: 'RATCHET_CHECK_BASE' });
  });

  test('resolveBase_WithAllZerosEnvBase_ShouldSkipIt', () => {
    const zeros = '0'.repeat(40);
    const { lookups } = repo({ HEAD, [zeros]: zeros, 'origin/main': HEAD, 'HEAD~1': PARENT }, { 'origin/main': HEAD });
    expect(resolveBase(lookups, zeros)).toEqual({ sha: PARENT, how: 'HEAD~1' });
  });

  test('resolveBase_WithEnvBaseNotInTheClone_ShouldFallThroughToMergeBase', () => {
    const { lookups } = repo({ HEAD, 'origin/main': MAIN_MB, 'HEAD~1': PARENT }, { 'origin/main': MAIN_MB });
    expect(resolveBase(lookups, ENV_SHA)).toEqual({ sha: MAIN_MB, how: 'merge-base with origin/main' });
  });

  test('resolveBase_WithBlankOrUnsetEnvBase_ShouldIgnoreIt', () => {
    const { lookups } = repo({ HEAD, 'origin/main': MAIN_MB }, { 'origin/main': MAIN_MB });
    expect(resolveBase(lookups, undefined)?.how).toBe('merge-base with origin/main');
    expect(resolveBase(lookups, '  ')?.how).toBe('merge-base with origin/main');
  });

  test('resolveBase_WhenOriginMainMergeBaseDiffersFromHead_ShouldUseTheMergeBase', () => {
    const { lookups } = repo({ HEAD, 'origin/main': MAIN_MB, 'HEAD~1': PARENT }, { 'origin/main': MAIN_MB });
    expect(resolveBase(lookups, undefined)).toEqual({ sha: MAIN_MB, how: 'merge-base with origin/main' });
  });

  test('resolveBase_WhenMergeBaseEqualsHead_ShouldFallBackToParent', () => {
    const { lookups } = repo({ HEAD, 'origin/main': HEAD, 'HEAD~1': PARENT }, { 'origin/main': HEAD });
    expect(resolveBase(lookups, undefined)).toEqual({ sha: PARENT, how: 'HEAD~1' });
  });

  test('resolveBase_WithStaleLocalMainAndOriginMainAtHead_ShouldNotUseLocalMain', () => {
    const { lookups, mergeBaseCalls } = repo(
      { HEAD, 'origin/main': HEAD, main: STALE_MB, 'HEAD~1': PARENT },
      { 'origin/main': HEAD, main: STALE_MB },
    );
    expect(resolveBase(lookups, undefined)).toEqual({ sha: PARENT, how: 'HEAD~1' });
    expect(mergeBaseCalls).toEqual(['HEAD..origin/main']);
  });

  test('resolveBase_WithoutOriginMain_ShouldUseLocalMain', () => {
    const { lookups } = repo({ HEAD, main: STALE_MB, 'HEAD~1': PARENT }, { main: STALE_MB });
    expect(resolveBase(lookups, undefined)).toEqual({ sha: STALE_MB, how: 'merge-base with main' });
  });

  test('resolveBase_WithDepthOneClone_ShouldReturnNull', () => {
    const { lookups } = repo({ HEAD });
    expect(resolveBase(lookups, undefined)).toBeNull();
  });

  test('resolveBase_WithoutHead_ShouldReturnNull', () => {
    const { lookups } = repo({});
    expect(resolveBase(lookups, ENV_SHA)).toBeNull();
  });
});

describe('noBaseOutcome', () => {
  test('noBaseOutcome_WhenInCi_ShouldFail', () => {
    const o = noBaseOutcome('validate-effects', true);
    expect(o.exitCode).toBe(1);
    expect(o.message).toContain('fetch-depth');
  });

  test('noBaseOutcome_WhenLocal_ShouldPassAndSayNothingWasRatcheted', () => {
    const o = noBaseOutcome('validate-effects', false);
    expect(o.exitCode).toBe(0);
    expect(o.message).toContain('no base commit found');
  });
});
