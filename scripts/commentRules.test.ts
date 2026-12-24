import { describe, expect, test } from 'bun:test';
import {
  CONTRACT_SYSTEMS,
  commentBlocks,
  extractComments,
  findBadLinks,
  findBlockProblems,
  findForbidden,
  parseTag,
  type LinkContext,
} from './commentRules';

const kinds = (path: string, source: string) => findForbidden(path, source).map((f) => `${f.line}:${f.kind}`);

describe('findForbidden', () => {
  test('findForbidden_WithTicketDateAndHistoryInLineComments_ShouldFlagEach', () => {
    const source = ['// SHP-' + '999 fix', 'const a = 1; // since 2026-' + '01-02', '// this used to ' + 'differ', '// no longer ' + 'needed'].join('\n');
    expect(kinds('a.ts', source)).toEqual(['1:ticket', '2:date', '3:history', '4:history']);
  });

  test('findForbidden_WithBlockCommentContinuationLines_ShouldFlagThem', () => {
    const source = '/**\n * Previously ' + 'this ran twice.\n */\nconst a = 1;';
    expect(kinds('a.ts', source)).toEqual(['2:history']);
  });

  test('findForbidden_WithHtmlCommentInSvelte_ShouldFlagIt', () => {
    expect(kinds('A.svelte', '<!-- SHP-' + '12 -->\n<p>ok</p>')).toEqual(['1:ticket']);
  });

  test('findForbidden_WithTextInsideStringOrUrl_ShouldIgnoreIt', () => {
    const source = ["const label = 'SHP-" + "123';", "const url = 'https://x.test/SHP-" + "1';", 'const s = "a // SHP-' + '5";'].join('\n');
    expect(kinds('a.ts', source)).toEqual([]);
  });

  test('findForbidden_WithPlainProseAndCode_ShouldFlagNothing', () => {
    expect(kinds('a.ts', '// keeps the scan order stable\nconst ship = 1;')).toEqual([]);
  });

  test('findForbidden_WithRequestedLines_ShouldCheckOnlyThose', () => {
    const source = '// SHP-' + '1\n// SHP-' + '2';
    expect(findForbidden('a.ts', source, new Set([2])).map((f) => f.line)).toEqual([2]);
  });

  test('findForbidden_WithSlashesMidLineInMarkup_ShouldIgnoreThem', () => {
    expect(kinds('A.svelte', '<p>see a // SHP-' + '9</p>')).toEqual([]);
  });

  test('findForbidden_WithCssSlashLinesAndUrls_ShouldReadOnlyBlockComments', () => {
    const source = '/* SHP-' + '3 */\n// SHP-' + '4\n.a { background: url(//cdn.test/x.png); }';
    expect(kinds('a.css', source)).toEqual(['1:ticket']);
  });

  test('findForbidden_WithUnknownExtension_ShouldSkipTheFile', () => {
    expect(kinds('a.json', '// SHP-' + '1')).toEqual([]);
  });
});

describe('findForbidden', () => {
  test('findForbidden_WithTrailingCommentInSvelteScript_ShouldFlagIt', () => {
    const source = '<script lang="ts">\n  let a = 1; // SHP-' + '5\n</script>\n<p>x</p>';
    expect(kinds('A.svelte', source)).toEqual(['2:ticket']);
  });

  test('findForbidden_WithStyleAfterScript_ShouldSwitchSyntaxByRegion', () => {
    const source = '<script>\n</script>\n<p>a // SHP-' + '1</p>\n<style>\n  /* SHP-' + '2 */\n</style>';
    expect(kinds('A.svelte', source)).toEqual(['5:ticket']);
  });

  test('findForbidden_WithSlashesInTemplateLiteral_ShouldIgnoreThem', () => {
    const source = ['const q = `', '// SHP-' + '7 in the text', '`;', '// SHP-' + '8'].join('\n');
    expect(kinds('a.ts', source)).toEqual(['4:ticket']);
  });

  test('findForbidden_WithDateInTestFile_ShouldFlagOnlyTicketAndHistory', () => {
    const source = '// on 2026-' + '06-15\n// SHP-' + '3\n// used to ' + 'differ';
    expect(kinds('a.test.ts', source)).toEqual(['2:ticket', '3:history']);
    expect(kinds('a.ts', source)).toEqual(['1:date', '2:ticket', '3:history']);
  });
});

describe('extractComments', () => {
  test('extractComments_WithCodeAfterBlockCommentCloses_ShouldKeepTheCode', () => {
    const m = extractComments('a(); /* x */ b(); // y', 'script');
    expect(m.get(1)?.includes('x')).toBe(true);
    expect(m.get(1)?.includes('y')).toBe(true);
  });
});

describe('findForbidden', () => {
  test('findForbidden_WithNowWordsAndDateNow_ShouldFlagOnlyTheWords', () => {
    const source = ['// works now', '// ok before this ' + 'change', 'const t = Date.now(); // WHY: clock', '// WHY: a Date.now stamp'].join('\n');
    expect(kinds('a.ts', source)).toEqual(['1:history', '2:history']);
  });

  test('findForbidden_WithIdentifiersContainingNow_ShouldFlagNothing', () => {
    expect(kinds('a.ts', '// WHY: nowRef holds the snow depth, know it\n// WHY: Date.now() and performance.now()')).toEqual([]);
  });
});

describe('findForbidden', () => {
  test('findForbidden_WithSlashesInRegexLiteral_ShouldNotOpenComment', () => {
    const source = ['const a = /(^|\\/)generated\\//; // SHP-' + '5', 'const b = s.replace(/^\\//, ""); // SHP-' + '6'].join('\n');
    expect(kinds('a.ts', source)).toEqual(['1:ticket', '2:ticket']);
  });

  test('findForbidden_WithQuoteInRegexLiteral_ShouldStillFlagTrailingComment', () => {
    expect(kinds('a.ts', "const a = /['\"]/.test(x); // SHP-" + '5')).toEqual(['1:ticket']);
    expect(kinds('a.ts', "const a = /[/]'/; // SHP-" + '5')).toEqual(['1:ticket']);
  });

  test('findForbidden_WithRegexAfterOperatorsAndDivision_ShouldTellThemApart', () => {
    expect(kinds('a.ts', 'function f() { return /a\'/.test(x); } // SHP-' + '1')).toEqual(['1:ticket']);
    expect(kinds('a.ts', 'f(a, /"/, b); // SHP-' + '2')).toEqual(['1:ticket']);
    expect(kinds('a.ts', 'const r = total / count; // SHP-' + '3')).toEqual(['1:ticket']);
    expect(kinds('a.ts', 'const r = (a) / b / c; // SHP-' + '4')).toEqual(['1:ticket']);
  });
});

describe('parseTag', () => {
  test('parseTag_WithEachOfTheFourTags_ShouldReturnTagAndArgument', () => {
    expect(parseTag('WHY: because')).toEqual({ tag: 'WHY', arg: '' });
    expect(parseTag('INVARIANT(a.test.ts): stays')).toEqual({ tag: 'INVARIANT', arg: 'a.test.ts' });
    expect(parseTag('INVARIANT(): no guard yet')).toEqual({ tag: 'INVARIANT', arg: '' });
    expect(parseTag('MUST-MATCH(ship-server:x/y.cs): agree')).toEqual({ tag: 'MUST-MATCH', arg: 'ship-server:x/y.cs' });
    expect(parseTag('CONTRACT(Logistics): fixed width')).toEqual({ tag: 'CONTRACT', arg: 'Logistics' });
  });

  test('parseTag_WithNearMisses_ShouldReturnNull', () => {
    for (const text of ['WHY because', 'why: x', 'WHY:x', 'INVARIANT: x', 'CONTRACT(Logistics) x', 'NOTE: x']) {
      expect(parseTag(text)).toBeNull();
    }
  });
});

describe('commentBlocks', () => {
  test('commentBlocks_WithConsecutiveLineComments_ShouldJoinThemUntilCodeSplits', () => {
    const source = ['// WHY: a', '// b', 'const x = 1; // c', '// d', '', '// e'].join('\n');
    const blocks = commentBlocks('a.ts', source).map((b) => [b.startLine, b.endLine, b.firstText]);
    expect(blocks).toEqual([[1, 2, 'WHY: a'], [3, 3, 'c'], [4, 4, 'd'], [6, 6, 'e']]);
  });

  test('commentBlocks_WithJsDocBlock_ShouldTakeFirstTextAfterStars', () => {
    const source = '/**\n * WHY: reason\n * more\n */\nconst a = 1;';
    expect(commentBlocks('a.ts', source)).toMatchObject([{ startLine: 1, endLine: 4, firstText: 'WHY: reason' }]);
  });

  test('commentBlocks_WithOpenerAtLineEnd_ShouldStartBlockOnThatLine', () => {
    expect(commentBlocks('a.ts', 'const a = 1; /*\nWHY: x\n*/')[0]).toMatchObject({ startLine: 1, endLine: 3, firstText: 'WHY: x' });
  });

  test('commentBlocks_WithSvelteRegions_ShouldFindBlocksInEach', () => {
    const source = '<script>\n  // WHY: s\n</script>\n<!-- WHY: m\n  more -->\n<style>\n  /* WHY: c */\n</style>';
    expect(commentBlocks('A.svelte', source).map((b) => [b.startLine, b.endLine])).toEqual([[2, 2], [4, 5], [7, 7]]);
  });
});

describe('findBlockProblems', () => {
  const problems = (path: string, source: string, lines?: number[]) =>
    findBlockProblems(path, source, lines ? new Set(lines) : undefined).map((f) => `${f.line}:${f.kind}`);

  test('findBlockProblems_WithoutTagOnFirstLine_ShouldReportUntaggedOncePerBlock', () => {
    expect(problems('a.ts', '// restates the code\n// WHY: second line does not help\nconst a = 1;')).toEqual(['1:untagged']);
  });

  test('findBlockProblems_WithTagOnFirstLine_ShouldCoverTheWholeBlock', () => {
    expect(problems('a.ts', '// WHY: reason\n// continues\nconst a = 1;')).toEqual([]);
  });

  test('findBlockProblems_WithAddedLines_ShouldReportOnlyTheirBlocks', () => {
    const source = '// old\nconst a = 1;\n// new';
    expect(problems('a.ts', source, [3])).toEqual(['3:untagged']);
    expect(problems('a.ts', source, [2])).toEqual([]);
    expect(problems('a.ts', source)).toEqual(['1:untagged', '3:untagged']);
  });

  test('findBlockProblems_WithLineAddedMidBlock_ShouldReportTheBlock', () => {
    expect(problems('a.ts', '// first\n// second\n// third', [2])).toEqual(['1:untagged']);
  });

  test('findBlockProblems_WithBlockOverTenLines_ShouldReportTooLong', () => {
    const ten = Array.from({ length: 10 }, (_, i) => (i === 0 ? '// WHY: x' : '// y'));
    expect(problems('a.ts', ten.join('\n'))).toEqual([]);
    expect(problems('a.ts', [...ten, '// z'].join('\n'))).toEqual(['1:too-long']);
  });

  test('findBlockProblems_WithDirectivesAndValidatorMarkers_ShouldNeedNoTag', () => {
    const source = [
      '// eslint-disable-next-line x',
      '// @ts-expect-error x',
      '// @ts-ignore',
      '/* @vite-ignore */',
      '// svelte-ignore a11y_autofocus',
      '// prettier-ignore',
      '/// <reference types="vite/client" />',
      '// permissions-map: New shipment link',
      '// effect: reviewed — reads and writes differ',
      '// native-control: reviewed - reason',
      '// @ts-nocheck',
    ].join('\n');
    expect(problems('a.ts', source)).toEqual([]);
    expect(problems('A.svelte', '<!-- button-size: full - reason -->\n<!-- svelte-ignore a11y_autofocus -->')).toEqual([]);
  });

  test('findBlockProblems_WithMarkerOnAnyLine_ShouldExemptTheBlock', () => {
    expect(problems('a.ts', '// explains the gate\n// permissions-map: New shipment link\nconst a = 1;')).toEqual([]);
    expect(problems('a.ts', '// explains\n// design-colour: reviewed - reason\nconst a = 1;')).toEqual([]);
    expect(problems('a.ts', '// explains\n// effect: reviewed — reads and writes differ\n$effect(() => {});')).toEqual([]);
    expect(problems('a.ts', '// explains\n// not a marker\nconst a = 1;')).toEqual(['1:untagged']);
  });

  test('findBlockProblems_WithACopyMarker_ShouldPassOnlyWhenItGivesAReason', () => {
    expect(problems('a.svelte', '<!-- ui-copy: reviewed - one word on every list -->\n<p>a</p>')).toEqual([]);
    expect(problems('a.svelte', '<!-- ui-copy: reviewed -->\n<p>a</p>')).toEqual(['1:untagged']);
  });

  test('findBlockProblems_WithCssAndMarkupComments_ShouldNeedATag', () => {
    expect(problems('a.css', '/* plain */\n.a { color: red; }\n/* WHY: tagged */')).toEqual(['1:untagged']);
    expect(problems('A.svelte', '<!-- plain -->\n<!-- WHY: ok -->')).toEqual(['1:untagged']);
  });

  test('findBlockProblems_WithEmptyComment_ShouldReportUntagged', () => {
    expect(problems('a.ts', '//\nconst a = 1;')).toEqual(['1:untagged']);
  });
});

describe('findBadLinks', () => {
  const ctx: LinkContext = {
    isSrcOrScriptsFile: (arg) => ['latestRequest.test.ts', 'scripts/validate-role-gates.ts'].includes(arg),
    isTrackedFile: (arg) => ['package.json', 'src/global.css'].includes(arg),
    serverFileExists: (path) => (path === 'scripts/check-comment-conventions.sh' ? true : path.startsWith('missing') ? false : null),
  };
  const bad = (source: string, c: LinkContext = ctx) => findBadLinks('a.ts', source, c).map((f) => f.line);

  test('findBadLinks_WithInvariantTest_ShouldNeedAnExistingFileOrNone', () => {
    expect(bad('// INVARIANT(latestRequest.test.ts): ok')).toEqual([]);
    expect(bad('// INVARIANT(): no guard yet')).toEqual([]);
    expect(bad('// INVARIANT(gone.test.ts): renamed')).toEqual([1]);
  });

  test('findBadLinks_WithMustMatchFile_ShouldNeedATrackedFile', () => {
    expect(bad('// MUST-MATCH(package.json): ok\n// MUST-MATCH(src/global.css): ok')).toEqual([]);
    expect(bad('// MUST-MATCH(nothing.ts): x')).toEqual([1]);
    expect(bad('// MUST-MATCH(ship-server:scripts/check-comment-conventions.sh): ok')).toEqual([]);
    expect(bad('// MUST-MATCH(ship-server:missing/x.cs): gone')).toEqual([1]);
    expect(bad('// MUST-MATCH(ship-server:anything.cs): sibling absent', { ...ctx, serverFileExists: () => null })).toEqual([]);
  });

  test('findBadLinks_WithContractSystem_ShouldNeedOneOnTheList', () => {
    for (const system of CONTRACT_SYSTEMS) expect(bad(`// CONTRACT(${system}): fact`)).toEqual([]);
    expect(bad('// CONTRACT(Oracle): fact')).toEqual([1]);
  });

  test('findBadLinks_WithEveryTaggedBlock_ShouldCheckTheLinkAndSkipWhy', () => {
    expect(bad('// WHY: x\nconst a = 1;\n/**\n * CONTRACT(Nope): y\n */')).toEqual([3]);
  });
});
