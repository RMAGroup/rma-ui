/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { extractClassAttributes } from './componentClassRules';
import {
  blankAllComments,
  BUTTON_LIKE_CLASSES,
  BUTTON_SHARED_CLASSES,
  LIST_ROW_CLASSES,
  unlistedButtonClasses,
  checkCodeReads,
  checkContrast,
  checkStylesheetReads,
  composite,
  CONTRAST_PAIRS,
  contrastRatio,
  declaredTokens,
  describeResult,
  extractTokenSets,
  findTintedButtons,
  isRootSelector,
  MARK_MIN,
  PALETTE_TOKENS,
  parseColour,
  parseRules,
  resolveValue,
  retiredClassesIn,
  styledCompound,
  tintTokens,
  type ContrastPair,
} from './tokenRules';

const GLOBAL_CSS = ['tokens', 'elements'].map((f) => readFileSync(resolve(import.meta.dir, `../src/lib/styles/${f}.css`), 'utf8')).join('\n');

const rgb = (r: number, g: number, b: number, a = 1) => ({ r, g, b, a });
const WHITE = rgb(255, 255, 255);
const BLACK = rgb(0, 0, 0);

describe('parseRules', () => {
  test('parseRules_WithCommentsAndMultiLineSelector_ShouldReturnSelectorBodyAndKeepLines', () => {
    const css = '/* a\n   comment */\n.a,\n.b {\n  color: red;\n}\n.c { top: 0; }\n';
    const rules = parseRules(css);
    expect(rules.map((r) => r.selector)).toEqual(['.a,\n.b', '.c']);
    expect(rules[0].line).toBe(3);
    expect(rules[0].bodyLine).toBe(4);
    expect(rules[1].line).toBe(7);
  });

  test('parseRules_WithMediaQuery_ShouldEnterItAndCarryThePrelude', () => {
    const css = '@media (max-width: 600px) {\n  .a { color: red; }\n}\n';
    const rules = parseRules(css);
    expect(rules.map((r) => [r.selector, r.atRule])).toEqual([['.a', '@media (max-width: 600px)']]);
    expect(rules[0].line).toBe(2);
  });

  test('parseRules_WithKeyframesAndContainer_ShouldEnterThem', () => {
    const css = '@keyframes spin {\n  from { opacity: var(--a); }\n  to { opacity: 1; }\n}\n@container card (min-width: 400px) {\n  .a { color: var(--b); }\n}\n';
    const rules = parseRules(css);
    expect(rules.map((r) => [r.selector, r.atRule, r.line])).toEqual([
      ['from', '@keyframes spin', 2],
      ['to', '@keyframes spin', 3],
      ['.a', '@container card (min-width: 400px)', 6],
    ]);
  });

  test('parseRules_WithDeclarationOnlyAtRule_ShouldUseTheAtRuleAsSelector', () => {
    const rules = parseRules('@font-face { font-family: X; src: url(x.woff2); }\n.a { top: 0; }');
    expect(rules.map((r) => r.selector)).toEqual(['@font-face', '.a']);
  });
});

describe('isRootSelector', () => {
  test('isRootSelector_WithCompoundRootSelectors_ShouldReturnTrueOnlyForThem', () => {
    expect(isRootSelector(':root')).toBe(true);
    expect(isRootSelector(':root[data-theme="dark"]')).toBe(true);
    expect(isRootSelector(':root:not([data-theme="light"])')).toBe(true);
    expect(isRootSelector(':root.dark, :root')).toBe(true);
    expect(isRootSelector(':root .panel')).toBe(false);
    expect(isRootSelector('body')).toBe(false);
    expect(isRootSelector(':root, .panel')).toBe(false);
  });
});

describe('extractTokenSets', () => {
  const css = `
    :root { --a: #111111; --b: var(--a); }
    :root { --c: 1px; }
    .x { --local: 1; }
  `;

  test('extractTokenSets_WithPlainRootRules_ShouldCollectEveryRootDeclarationIntoLight', () => {
    const { light, dark } = extractTokenSets(css);
    expect([...light.keys()]).toEqual(['--a', '--b', '--c']);
    expect(dark).toBeNull();
  });

  test('extractTokenSets_WithDataThemeDarkBlock_ShouldOverlayLightIntoDarkSet', () => {
    const { light, dark } = extractTokenSets(`${css}\n:root[data-theme="dark"] { --a: #eeeeee; }`);
    expect(light.get('--a')).toBe('#111111');
    expect(dark?.get('--a')).toBe('#eeeeee');
    expect(dark?.get('--b')).toBe('var(--a)');
  });

  test('extractTokenSets_WithPrefersColorSchemeDarkMedia_ShouldOverlayDarkSet', () => {
    const { dark } = extractTokenSets(`${css}\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) { --a: #fafafa; }\n}`);
    expect(dark?.get('--a')).toBe('#fafafa');
  });
});

describe('declaredTokens', () => {
  test('declaredTokens_WithNameInAnyRuleBody_ShouldDeclareIt', () => {
    const css = ':root { --a: 1px; }\n.x { --local: 2px; margin: var(--a); }\n@media (min-width: 1px) { .y { --in-media: 3px; } }';
    expect([...declaredTokens(css)].sort()).toEqual(['--a', '--in-media', '--local']);
  });

  test('declaredTokens_WithBemModifierInSelector_ShouldNotDeclareIt', () => {
    const css = '.card--clickable:hover { color: red; }\n.a--pin:not(.b) { top: 0; }\n.row--disabled::before { content: ""; }\n.x--highlighted:focus-visible, .y--delete:hover { top: 1px; }';
    expect([...declaredTokens(css)]).toEqual([]);
  });

  test('declaredTokens_WithNameInsideKeyframes_ShouldDeclareIt', () => {
    expect(declaredTokens('@keyframes k { from { --step: 0; } to { --step: 1; } }').has('--step')).toBe(true);
  });
});

describe('resolveValue', () => {
  const tokens = new Map([
    ['--a', '#112233'],
    ['--b', 'var(--a)'],
    ['--c', 'var(--b)'],
    ['--loop', 'var(--loop)'],
  ]);
  test('resolveValue_WithVarChain_ShouldFollowItToPlainValue', () => {
    expect(resolveValue('var(--c)', tokens)).toBe('#112233');
    expect(resolveValue(' #fff ', tokens)).toBe('#fff');
  });
  test('resolveValue_WithUndeclaredTokenOrCycle_ShouldUseFallbackOrGiveUp', () => {
    expect(resolveValue('var(--nope, #123456)', tokens)).toBe('#123456');
    expect(resolveValue('var(--nope)', tokens)).toBe('var(--nope)');
    expect(resolveValue('var(--loop)', tokens)).toBe('var(--loop)');
  });
});

describe('parseColour', () => {
  test('parseColour_WithHexInFourLengths_ShouldParseEach', () => {
    expect(parseColour('#fff')).toEqual(rgb(255, 255, 255));
    expect(parseColour('#1f2b29')).toEqual(rgb(31, 43, 41));
    expect(parseColour('#00000080')?.a).toBeCloseTo(0.5, 2);
    expect(parseColour('#abcd')?.a).toBeCloseTo(0xdd / 255, 3);
  });
  test('parseColour_WithRgbRgbaAndHsl_ShouldParseEachSyntax', () => {
    expect(parseColour('rgba(51, 96, 133, 0.12)')).toEqual(rgb(51, 96, 133, 0.12));
    expect(parseColour('rgb(31 43 41 / 0.08)')).toEqual(rgb(31, 43, 41, 0.08));
    expect(parseColour('rgb(0 0 0 / 50%)')?.a).toBe(0.5);
    const hsl = parseColour('hsl(0, 0%, 100%)');
    expect(hsl && Math.round(hsl.r)).toBe(255);
    const blue = parseColour('hsl(214, 55%, 44%)');
    expect(blue && [Math.round(blue.r), Math.round(blue.g), Math.round(blue.b)]).toEqual([50, 104, 174]);
  });
  test('parseColour_WithNonColourValue_ShouldReturnNull', () => {
    expect(parseColour('var(--a)')).toBeNull();
    expect(parseColour('1px solid red')).toBeNull();
    expect(parseColour('transparent')).toBeNull();
    expect(parseColour('#12')).toBeNull();
  });
});

describe('contrastRatio', () => {
  test('contrastRatio_WithBlackOnWhiteOrSameColour_ShouldReturn21Or1', () => {
    expect(contrastRatio(BLACK, WHITE)).toBeCloseTo(21, 5);
    expect(contrastRatio(WHITE, WHITE)).toBe(1);
  });
  test('contrastRatio_WithSwappedColours_ShouldReturnSameRatio', () => {
    expect(contrastRatio(WHITE, BLACK)).toBeCloseTo(contrastRatio(BLACK, WHITE), 10);
  });
  test('contrastRatio_WithOldGreyAndSoftInk_ShouldMatchPublishedWcagFigures', () => {
    expect(contrastRatio(parseColour('#777777')!, WHITE)).toBeCloseTo(4.48, 2);
    expect(contrastRatio(parseColour('#55625f')!, WHITE)).toBeCloseTo(6.37, 2);
  });
});

test('composite_WithTranslucentOverOpaque_ShouldBlendThem', () => {
  expect(composite(rgb(0, 0, 0, 0.5), WHITE)).toEqual(rgb(127.5, 127.5, 127.5));
  expect(composite(rgb(10, 20, 30, 1), WHITE)).toEqual(rgb(10, 20, 30));
});

const contrastTokens = new Map([
  ['--ink', '#000000'],
  ['--text', 'var(--ink)'],
  ['--surface', '#ffffff'],
  ['--faint', '#bbbbbb'],
  ['--mark', '#7f8b87'],
  ['--tint', 'rgba(0, 0, 0, 0.5)'],
  ['--word', '#ffffff'],
]);
const pair = (p: Partial<ContrastPair> & Pick<ContrastPair, 'fg' | 'bg'>): ContrastPair => ({ kind: 'text', ...p });

test('checkContrast_WithVarChains_ShouldResolveAndJudgeAgainstTextMinimum', () => {
  const [good, bad] = checkContrast(contrastTokens, 'light', [pair({ fg: '--text', bg: '--surface' }), pair({ fg: '--faint', bg: '--surface' })]);
  expect(good.pass).toBe(true);
  expect(good.ratio).toBeCloseTo(21, 3);
  expect(bad.pass).toBe(false);
  expect(bad.min).toBe(4.5);
});

test('checkContrast_WithMarkPair_ShouldNeedHigherMinimumInDarkSet', () => {
  const mark = pair({ kind: 'mark', fg: '--mark', bg: '--surface' });
  const [light] = checkContrast(contrastTokens, 'light', [mark]);
  const [dark] = checkContrast(contrastTokens, 'dark', [mark]);
  expect(light.min).toBe(MARK_MIN.light);
  expect(light.pass).toBe(true); // WHY: 3.53:1, just over the light minimum
  expect(dark.min).toBe(MARK_MIN.dark);
  expect(dark.pass).toBe(false);
});

test('checkContrast_WithWaiver_ShouldUseItsOwnMinimum', () => {
  const [r] = checkContrast(contrastTokens, 'light', [pair({ fg: '--faint', bg: '--surface', min: 1.5, waiver: 'because' })]);
  expect(r.min).toBe(1.5);
  expect(r.pass).toBe(true);
});

test('checkContrast_WithTranslucentBackground_ShouldLayItOverItsBaseFirst', () => {
  const [r] = checkContrast(contrastTokens, 'light', [pair({ kind: 'tint', fg: '--word', bg: '--tint', base: '--surface' })]);
  // WHY: 50% black over white is #808080; white on it is 3.98:1.
  expect(r.ratio).toBeCloseTo(3.98, 2);
  expect(r.pass).toBe(false);
  const [noBase] = checkContrast(contrastTokens, 'light', [pair({ kind: 'tint', fg: '--word', bg: '--tint' })]);
  expect(noBase.problem).toContain('translucent');
});

test('checkContrast_WithMissingOrNonColourToken_ShouldFail', () => {
  const [missing, notColour] = checkContrast(new Map([['--a', '1px'], ['--b', '#fff']]), 'light', [
    pair({ fg: '--zzz', bg: '--b' }),
    pair({ fg: '--a', bg: '--b' }),
  ]);
  expect(missing.pass).toBe(false);
  expect(missing.problem).toContain('--zzz');
  expect(notColour.pass).toBe(false);
});

test('describeResult_WithResult_ShouldNamePairSetAndNumbers', () => {
  const [r] = checkContrast(contrastTokens, 'light', [pair({ fg: '--text', bg: '--surface' })]);
  expect(describeResult(r)).toBe('--text on --surface [light]: 21.00:1 (min 4.5)');
});

const { light: globalLight, dark: globalDark } = extractTokenSets(GLOBAL_CSS);

test('extractTokenSets_WithGlobalCss_ShouldHaveLightSetAndNoDarkSet', () => {
  expect(globalLight.size).toBeGreaterThan(100);
  expect(globalDark).toBeNull();
});

test('checkContrast_WithDefaultPairs_ShouldCoverTextMarkFillAndTintKinds', () => {
  const kinds = new Set(CONTRAST_PAIRS.map((p) => p.kind));
  expect([...kinds].sort()).toEqual(['fill', 'mark', 'text', 'tint']);
  // WHY: 3 tints x (strong, muted) x 2 grounds, the tint's own colour (5), the command palette rows (2).
  expect(CONTRAST_PAIRS.filter((p) => p.kind === 'tint')).toHaveLength(19);
  expect(CONTRAST_PAIRS.filter((p) => p.kind === 'mark')).toHaveLength(6 * 6 + 5);
});

test('checkContrast_WithGlobalCssLightSet_ShouldPassEveryPair', () => {
  const failing = checkContrast(globalLight, 'light').filter((r) => !r.pass);
  expect(failing.map(describeResult)).toEqual([]);
});

test('checkContrast_WithStatusMarksOnEverySurface_ShouldReachMarkMinimum', () => {
  const marks = checkContrast(globalLight, 'light').filter((r) => r.pair.kind === 'mark' && r.pair.fg.startsWith('--mark-'));
  expect(new Set(marks.map((m) => m.pair.bg))).toEqual(
    new Set(['--cardBg', '--background', '--surface-subtle', '--surface-highlight', '--primary-tint-bg', '--warning-tint-bg']),
  );
  for (const m of marks) expect(m.ratio).toBeGreaterThanOrEqual(3.5);
  const onPanel = Object.fromEntries(marks.filter((m) => m.pair.bg === '--cardBg').map((m) => [m.pair.fg, m.ratio ?? 0]));
  expect(onPanel['--mark-done']).toBeCloseTo(5.72, 2);
  expect(onPanel['--mark-changes']).toBeCloseTo(5.6, 2);
  expect(onPanel['--mark-pending']).toBeCloseTo(6.66, 2);
});

test('checkContrast_WithTableRowSurfaces_ShouldKeepTextAndLinksReadable', () => {
  const rows = checkContrast(globalLight, 'light').filter(
    (r) => r.pair.kind === 'text' && (r.pair.bg === '--surface-highlight' || r.pair.bg === '--surface-money'),
  );
  expect(rows.map((r) => `${r.pair.fg} on ${r.pair.bg}`).sort()).toEqual([
    '--primary on --surface-highlight',
    '--primary on --surface-money',
    '--text-muted on --surface-highlight',
    '--text-muted on --surface-money',
    '--textColor on --surface-highlight',
    '--textColor on --surface-money',
  ]);
  for (const r of rows) expect(r.ratio).toBeGreaterThanOrEqual(4.5);
});

test('checkContrast_WithDraftAndOffMarks_ShouldClearMarkMinimumOnLowestSurface', () => {
  const marks = checkContrast(globalLight, 'light').filter((r) => r.pair.fg === '--mark-draft' || r.pair.fg === '--mark-off');
  const lowest = marks.reduce((a, b) => ((a.ratio ?? 99) <= (b.ratio ?? 99) ? a : b));
  // WHY: the lowest surface is a warning notice over the page ground. #6d7975 is the smallest step
  // that clears 3.5 on every surface: #6e7a76 would be 3.46.
  expect(lowest.pair.bg).toBe('--warning-tint-bg');
  expect(lowest.ratio).toBeGreaterThanOrEqual(3.5);
  expect(lowest.ratio).toBeLessThan(3.51);
  expect(globalLight.get('--mark-draft')).toBe('#6d7975');
  expect(globalLight.get('--mark-off')).toBe('#6d7975');
  expect(globalLight.get('--text-disabled')).toBe('var(--stone)');
});

test('checkContrast_WithDarkOverlayAddedToGlobalCss_ShouldHoldMarksToDarkMinimum', () => {
  const withDark = extractTokenSets(`${GLOBAL_CSS}\n:root[data-theme="dark"] { --stone: #7f8b87; }`);
  expect(withDark.dark).not.toBeNull();
  const failing = checkContrast(withDark.dark!, 'dark').filter((r) => !r.pass);
  expect(failing.some((r) => r.pair.kind === 'mark')).toBe(true);
});

describe('checkStylesheetReads', () => {
  test('checkStylesheetReads_WithPaletteReadOutsideRoot_ShouldReportPaletteRead', () => {
    const css = ':root {\n  --text-muted: var(--soft);\n  --soft: #555555;\n}\n.a {\n  color: var(--soft);\n}\n';
    const found = checkStylesheetReads(css);
    expect(found.map((f) => [f.rule, f.name, f.line])).toEqual([['palette-read', '--soft', 6]]);
  });

  test('checkStylesheetReads_WithPaletteReadInDarkOverlay_ShouldReportNothing', () => {
    const css = ':root { --text-muted: var(--soft); --soft: #555555; }\n:root[data-theme="dark"] { --text-muted: var(--paper); --paper: #111111; }\n';
    expect(checkStylesheetReads(css)).toEqual([]);
  });

  test('checkStylesheetReads_WithEachPaletteName_ShouldReportPaletteRead', () => {
    for (const name of PALETTE_TOKENS) {
      expect(checkStylesheetReads(`:root { ${name}: #000; }\n.a { color: var(${name}); }`).map((f) => f.rule)).toEqual(['palette-read']);
    }
  });

  test('checkStylesheetReads_WithRetiredOrUnknownName_ShouldReportUnlessUnknownHasFallback', () => {
    const css = ':root { --real: #000; }\n.a { color: var(--white); }\n.b { color: var(--text); }\n.c { color: var(--accent, currentColor); }\n.d { color: var(--real); }\n';
    expect(checkStylesheetReads(css).map((f) => [f.rule, f.name, f.line])).toEqual([
      ['retired-token', '--white', 2],
      ['unknown-token', '--text', 3],
    ]);
  });

  test('checkStylesheetReads_WithTokenDeclaredInScopedRule_ShouldTreatItAsKnown', () => {
    expect(checkStylesheetReads('.a { --size: 1px; }\n.b { width: var(--size); }')).toEqual([]);
  });

  test('checkStylesheetReads_WithReadsInsideKeyframesOrContainer_ShouldCheckThem', () => {
    const css = ':root { --real: #000; }\n@keyframes k {\n  from { opacity: var(--nope); }\n}\n@container (min-width: 1px) {\n  .a { color: var(--also-nope); }\n  .b { color: var(--real); }\n}\n@media (min-width: 1px) {\n  .c { color: var(--paper); }\n}\n';
    expect(checkStylesheetReads(css).map((f) => [f.rule, f.name, f.line])).toEqual([
      ['unknown-token', '--nope', 3],
      ['unknown-token', '--also-nope', 6],
      ['palette-read', '--paper', 10],
    ]);
  });

  test('checkStylesheetReads_WithBemModifierInSelector_ShouldNotMakeTokenKnown', () => {
    const css = '.card--clickable:hover { color: red; }\n.a { width: var(--clickable); }\n';
    expect(checkStylesheetReads(css).map((f) => [f.rule, f.name])).toEqual([['unknown-token', '--clickable']]);
  });

  test('checkStylesheetReads_WithScopedRuleSettingColourToken_ShouldReportScopedTokenColour', () => {
    const css = ':root { --cardBg: #ffffff; --textColor: #111111; --space: 1px; }\n.x {\n  margin: 0;\n  --cardBg: #000;\n}\n.y { --space: 2px; --local: #123456; }\n:root[data-theme="dark"] { --cardBg: #111111; }\n';
    expect(checkStylesheetReads(css).map((f) => [f.rule, f.name, f.line])).toEqual([['scoped-token-colour', '--cardBg', 4]]);
    const other = ':root { --cardBg: #ffffff; --textColor: #111111; --danger: #a00; }\n.a { --cardBg: var(--danger); }\n.b { --textColor: white; }\n.c { --cardBg: var(--cardBg); }\n';
    expect(checkStylesheetReads(other).map((f) => [f.name, f.line])).toEqual([['--cardBg', 2], ['--textColor', 3], ['--cardBg', 4]]);
  });

  test('checkStylesheetReads_WithMultiLineSelectorAndBody_ShouldReportTheReadLine', () => {
    const css = '.a,\n.b {\n  margin: 0;\n  color: var(--ink);\n}\n';
    expect(checkStylesheetReads(css).map((f) => f.line)).toEqual([4]);
  });

  test('checkStylesheetReads_WithGlobalCss_ShouldReportNothing', () => {
    expect(checkStylesheetReads(GLOBAL_CSS).map((f) => `${f.line} ${f.rule} ${f.name}`)).toEqual([]);
  });
});

describe('checkCodeReads', () => {
  const declared = declaredTokens(':root { --primary: #000; --chart-bar: var(--primary); }');
  test('checkCodeReads_WithPaletteRetiredUnknownOrRoleToken_ShouldReportAllButTheRole', () => {
    const source = "const a = 'var(--chart-bar)';\nconst b = 'var(--blue)';\nconst c = 'var(--mediumGray)';\nconst d = 'var(--nope)';\nconst e = 'var(--nope, red)';\n";
    expect(checkCodeReads(source, declared).map((f) => [f.rule, f.line])).toEqual([
      ['palette-read', 2],
      ['retired-token', 3],
      ['unknown-token', 4],
    ]);
  });
  test('checkCodeReads_WithTokenOnlyInComment_ShouldReportNothing', () => {
    expect(checkCodeReads("// uses var(--blue) once\n/* var(--white) */\n<!-- var(--black) -->\n", declared)).toEqual([]);
  });
});

describe('blankAllComments', () => {
  test('blankAllComments_WithCssHtmlAndLineComments_ShouldBlankThemAndKeepLines', () => {
    const out = blankAllComments('a /* comment\ny */ b\n// line comment\n<!-- d -->e\nurl(http://x)');
    expect(out.split('\n')).toHaveLength(5);
    expect(out).not.toContain('comment');
    expect(out).not.toMatch(/[ycd]\b.*\*\//);
    expect(out).toContain('url(http://x)');
  });
});

const tintCount = (selector: string) => findTintedButtons(`${selector} { background: var(--primary-tint-bg); }`).length;

describe('findTintedButtons', () => {
  test('findTintedButtons_WithButtonRuleReadingTint_ShouldReportIt', () => {
    const css = [
      'button.danger-trigger { background: var(--danger-tint-bg); }',
      'button.small:hover:not(:disabled) { background-color: var(--primary-tint-bg); }',
      '.btn-primary:hover { background: var(--warning-tint-bg); }',
    ].join('\n');
    expect(findTintedButtons(css).map((f) => f.line)).toEqual([1, 2, 3]);
  });

  test('findTintedButtons_WithNoticesBadgesAndChips_ShouldReportNothing', () => {
    const css = '.panel-notice--alert { background: var(--danger-tint-bg); }\n.alert { background-color: var(--danger-tint-bg); }\n.panel-chip-info { background: var(--primary-tint-bg); }\n:root { --danger-tint-bg: rgba(0, 0, 0, 0.1); }';
    expect(findTintedButtons(css)).toEqual([]);
  });

  test('findTintedButtons_WithButtonRuleReadingNoTint_ShouldReportNothing', () => {
    expect(findTintedButtons('button.danger-trigger:not(:disabled):hover { color: var(--danger); border-color: var(--danger); }')).toEqual([]);
  });

  test('findTintedButtons_WithClassNamedForButton_ShouldTreatItAsButtonRule', () => {
    const css = [
      '.nav-button:hover { background-color: var(--primary-tint-bg); }',
      '.copy-btn { background: var(--danger-tint-bg); }',
      '.btn-primary { background: var(--warning-tint-bg); }',
      '.view-toolbar button.small.help-button:hover { background: var(--primary-tint-bg); }',
    ].join('\n');
    expect(findTintedButtons(css).map((f) => f.line)).toEqual([1, 2, 3, 4]);
  });

  test('findTintedButtons_WithListedButtonClassNotNamedForButton_ShouldReportIt', () => {
    const css = '.provider-choice:not(:disabled):hover { background: var(--primary-tint-bg); }\n.view-toolbar .md-add:hover { background: var(--danger-tint-bg); }\n.provider-choices { background: var(--primary-tint-bg); }\n.md-add-row { background: var(--primary-tint-bg); }\n.tab:not(.active):hover { background: var(--primary-tint-bg); }\n.data-table .dt-sort:hover { background: var(--warning-tint-bg); }\n.tab-content { background: var(--primary-tint-bg); }\n';
    expect(findTintedButtons(css).map((f) => f.line)).toEqual([1, 2, 5, 6]);
  });

  test('findTintedButtons_WithModifierElementOrPrefixOfListedClass_ShouldReportOnlyModifiers', () => {
    const css = '.tab--group-end { background: var(--primary-tint-bg); }\n.vr-rail__item--active { background: var(--primary-tint-bg); }\n.tab-label { background: var(--primary-tint-bg); }\n.tabs-container { background: var(--primary-tint-bg); }\n.metric__label { background: var(--primary-tint-bg); }\n';
    expect(findTintedButtons(css).map((f) => f.line)).toEqual([1, 2]);
  });

  test('findTintedButtons_WithButtonSharedAndListRowClasses_ShouldListButtonsOnlyAndAllowListRowTint', () => {
    for (const c of [
      'tab', 'tabs-toggle', 'dt-sort', 'dialog-close', 'panel-close', 'vr-rail__item', 'activity-metric', 'metric--clickable',
      'chip-remove', 'selector-trigger', 'combobox-clear', 'segmented-control__option', 'text-input-clear', 'file-picker__clear',
      'filter-bar__reset',
    ]) {
      expect(BUTTON_LIKE_CLASSES).toContain(c);
    }
    expect([...BUTTON_SHARED_CLASSES]).toEqual(['active', 'signing-in', 'small', 'metric', 'avatar', 'dashboard-figure']);
    for (const c of BUTTON_SHARED_CLASSES) expect(BUTTON_LIKE_CLASSES).not.toContain(c);
    for (const c of ['selector-option', 'combobox-option', 'search-dropdown__row', 'bar-list__row', 'column-chart__column']) {
      expect(BUTTON_LIKE_CLASSES).not.toContain(c);
      expect(BUTTON_SHARED_CLASSES).not.toContain(c);
      expect(LIST_ROW_CLASSES).toContain(c);
    }
    expect(findTintedButtons('.selector-option--highlighted { background: var(--primary-tint-bg); }\n.search-dropdown__row:hover { background: var(--primary-tint-bg); }')).toEqual([]);
  });

  test('findTintedButtons_WithAStepOnAMap_ShouldAllowATintOnThePickedOneOnly', () => {
    const tinted = (selector: string) => findTintedButtons(`${selector} { background-color: var(--primary-tint-bg); }`).length;
    expect(tinted('.step-map__step--selected:not(.step-map__step--done)')).toBe(0);
    for (const s of ['.step-map__step', '.step-map__step:hover', '.step-map__step--done', 'button.step-map__step--selected', 'button.selector-option']) {
      expect(tinted(s)).toBe(1);
    }
  });

  test('findTintedButtons_WithSelectorStylingANonButtonElement_ShouldAllowTint', () => {
    for (const selector of [
      '.menu-contents a.active',
      'tr.active > td',
      '.panel-chip.active',
      '.panel-notice.small',
      '.notice-pill.small',
      'input.small',
      '.metric',
      '.avatar',
      '.tab .md-count',
      '.tab.active .panel-chip',
      '.active .notice-pill--warning',
    ]) {
      expect(tintCount(selector), selector).toBe(0);
    }
  });

  test('findTintedButtons_WithSelectorStylingAButton_ShouldReportTint', () => {
    for (const selector of ['.tab.active:hover', '.tabs-toggle button.active', '.tab:not(.active):hover', 'button.small:hover:not(:disabled)', '.metric--clickable:hover']) {
      expect(tintCount(selector), selector).toBe(1);
    }
  });

  test('findTintedButtons_WithCommaList_ShouldReportWhenAnySelectorStylesAButton', () => {
    expect(tintCount('.menu-contents a.active, .tab:hover')).toBe(1);
    expect(tintCount('.menu-contents a.active, tr.active > td')).toBe(0);
  });

  test('findTintedButtons_WithTokenAliasingTint_ShouldFollowItAndReportIt', () => {
    const css = ':root { --primary-tint-bg: rgba(0, 0, 0, 0.1); --wash: var(--primary-tint-bg); --wash-2: var(--wash); --plain: #fff; }\nbutton:hover { background: var(--wash-2); }\nbutton.x { background: var(--plain); }\n';
    expect(findTintedButtons(css).map((f) => [f.line, f.name])).toEqual([[2, 'button:hover']]);
    expect([...tintTokens(new Map([['--a-tint-bg', '#fff'], ['--b', 'var(--a-tint-bg)'], ['--c', '#000']]))].sort()).toEqual(['--a-tint-bg', '--b']);
  });

  test('findTintedButtons_WithStatusColourMixedLight_ShouldTreatItAsTint', () => {
    const css = ':root { --ring: color-mix(in srgb, var(--primary) 40%, transparent); }\nbutton:hover { background: color-mix(in srgb, var(--danger) 12%, transparent); }\n.copy-btn:hover { background: var(--ring); }\nbutton.ok { background: color-mix(in srgb, var(--textColor) 8%, var(--cardBg)); }\nbutton.w:hover { background: color-mix(in srgb, var(--danger) 10%, white); }\nbutton.s:hover { background: color-mix(in srgb, var(--warning) 10%, var(--cardBg)); }\n';
    expect(findTintedButtons(css).map((f) => f.line)).toEqual([2, 3, 5, 6]);
  });

  test('findTintedButtons_WithGlobalCss_ShouldReportNothing', () => {
    expect(findTintedButtons(GLOBAL_CSS)).toEqual([]);
  });
});

test('styledCompound_WithSelectors_ShouldReturnLastCompoundWithoutNot', () => {
  expect(styledCompound('.menu-contents a.active')).toBe('a.active');
  expect(styledCompound('tr.active > td')).toBe('td');
  expect(styledCompound('.tab:not(.active):hover')).toBe('.tab:hover');
  expect(styledCompound('.tabs-toggle button.active')).toBe('button.active');
  expect(styledCompound('.tab:not(.a:not(.b)) + .c~.d')).toBe('.d');
  expect(styledCompound('button.small:hover:not(:disabled)')).toBe('button.small:hover');
  expect(styledCompound('a[href="x y"] > .z')).toBe('.z');
  expect(styledCompound('.solo')).toBe('.solo');
});

test('unlistedButtonClasses_WithClasses_ShouldReturnThoseNotNamedListedSharedOrModifiers', () => {
  expect(unlistedButtonClasses(['nav-button', 'copy-btn', 'tab', 'tab--group-end', 'selector-option--selected', 'small', 'active', 'avatar', 'primary'])).toEqual(['primary']);
  expect(unlistedButtonClasses(['brand-new-thing', 'another', 'brand-new-thing'])).toEqual(['another', 'brand-new-thing']);
});

test('unlistedButtonClasses_WithEveryButtonClassInSrc_ShouldReturnNothing', () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.svelte') ? [`${dir}/${e.name}`] : []));
  const classes = new Set<string>();
  for (const file of walk(resolve(import.meta.dir, '../src'))) {
    for (const a of extractClassAttributes(readFileSync(file, 'utf8'))) if (a.tag === 'Button' || a.tag === 'button') for (const t of a.tokens) classes.add(t);
  }
  expect(classes.size).toBeGreaterThan(5);
  expect(unlistedButtonClasses(classes)).toEqual([]);
});

describe('retiredClassesIn', () => {
  test('retiredClassesIn_WithPillTextUtilityChipAndRailGlyphClasses_ShouldReturnThem', () => {
    expect(retiredClassesIn(new Set(['badge', 'success']))).toEqual(['badge']);
    expect(retiredClassesIn(new Set(['text-success', 'text-error', 'panel-chip-success', 'panel-chip-warning']))).toEqual(['text-success', 'text-error', 'panel-chip-success', 'panel-chip-warning']);
    expect(retiredClassesIn(new Set(['vr-rail__glyph', 'vr-rail__glyph--partial']))).toEqual(['vr-rail__glyph', 'vr-rail__glyph--partial']);
  });
  test('retiredClassesIn_WithStatusTextAndColourWord_ShouldReturnItButNotWithTone', () => {
    expect(retiredClassesIn(new Set(['status-text', 'success']))).toEqual(['status-text success']);
    expect(retiredClassesIn(new Set(['status-text', 'tone-success']))).toEqual([]);
    expect(retiredClassesIn(new Set(['success']))).toEqual([]);
  });
  test('retiredClassesIn_WithKeptDesignClasses_ShouldReturnNothing', () => {
    expect(retiredClassesIn(new Set(['status-mark', 'status-mark--done', 'panel-chip', 'panel-chip-danger', 'tone-warning']))).toEqual([]);
  });
});
