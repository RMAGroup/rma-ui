/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  checkTree,
  findColours,
  findCssColours,
  findStyleTags,
  findTableTags,
  isColourCheckedPath,
  isStyleCheckedPath,
  isTableCheckedPath,
  ratchetCssColours,
  TABLE_OWNER_FILES,
} from './designRules';
import { parseChangedLines } from './ratchetRules';

const PAGE = 'src/lib/pages/vendors/VendorsPage.svelte';
const lines = (found: Array<{ line: number }>) => found.map((f) => f.line);

test('findStyleTags_WithRealStyleBlock_ShouldFindItWithItsLine', () => {
  const source = '<script lang="ts">\n  let a = 1;\n</script>\n\n<p>x</p>\n\n<style>\n  p { color: red }\n</style>\n';
  expect(findStyleTags(source)).toEqual([{ line: 7, text: '<style>' }]);
});

test('findStyleTags_WithAttributesOrInsideSvelteHead_ShouldStillFindTheStyleTag', () => {
  expect(lines(findStyleTags('<style lang="scss">a{}</style>'))).toEqual([1]);
  expect(lines(findStyleTags('<svelte:head>\n  <style>a{}</style>\n</svelte:head>'))).toEqual([2]);
});

test('findStyleTags_WithStyleMentionedInAComment_ShouldFindNothing', () => {
  expect(findStyleTags('<!-- no <style> here -->\n<p>x</p>')).toEqual([]);
  expect(findStyleTags('<!--\n  Zero <style> per the doctrine.\n-->\n<p>x</p>')).toEqual([]);
});

test('findStyleTags_WithStyleNamedInAScriptCommentOrString_ShouldFindNothing', () => {
  const source = [
    '<script lang="ts">',
    '  // Zero <style>; the rule lives in global.css',
    '  /* the original <style> block was removed */',
    "  const sample = '<style>p {}</style>';",
    '  const tpl = `<style>${x}</style>`;',
    '</script>',
    '<p>x</p>',
  ].join('\n');
  expect(findStyleTags(source)).toEqual([]);
});

test('findStyleTags_WithStyleNamedInAnAttributeOrExpressionString_ShouldFindNothing', () => {
  expect(findStyleTags('<p title="<style>">x</p>')).toEqual([]);
  expect(findStyleTags("<p>{'<style>'}</p>")).toEqual([]);
  expect(findStyleTags('<p>use &lt;style&gt; sparingly</p>')).toEqual([]);
});

test('findStyleTags_WithCustomElementStartingWithStyle_ShouldFindNothing', () => {
  expect(findStyleTags('<style-guide>x</style-guide>\n<styled>y</styled>')).toEqual([]);
});

test('findStyleTags_WithRealTagAfterACommentMentioningOne_ShouldFindItOnTheRightLine', () => {
  const source = '<!-- no <style> -->\n<p>x</p>\n<style>a{}</style>';
  expect(lines(findStyleTags(source))).toEqual([3]);
});

test('isStyleCheckedPath_WithSvelteFileUnderSrc_ShouldCheckItAndNothingElse', () => {
  expect(isStyleCheckedPath(PAGE)).toBe(true);
  expect(isStyleCheckedPath('src/lib/components/elements/Panel.svelte')).toBe(true);
  expect(isStyleCheckedPath('src/routes/+layout.svelte')).toBe(true);
  expect(isStyleCheckedPath('src/lib/a.svelte.ts')).toBe(false);
  expect(isStyleCheckedPath('scripts/Thing.svelte')).toBe(false);
  expect(isStyleCheckedPath('src/global.css')).toBe(false);
});

test('findTableTags_WithEachOfTheSixTableTags_ShouldFindItWithItsLine', () => {
  const source = ['<table>', '<thead><tr><th>A</th></tr></thead>', '<tbody><tr><td>1</td></tr></tbody>', '</table>'].join('\n');
  expect(findTableTags(source).map((f) => `${f.line}:${f.tag}`)).toEqual([
    '1:table',
    '2:thead',
    '2:tr',
    '2:th',
    '3:tbody',
    '3:tr',
    '3:td',
  ]);
});

test('findTableTags_WithAttributesClassOrSpread_ShouldFindTheTag', () => {
  expect(findTableTags('<table class="data-table">x</table>').map((f) => f.tag)).toEqual(['table']);
  expect(findTableTags('<tr {...rowAttrs(row)}>x</tr>').map((f) => f.tag)).toEqual(['tr']);
  expect(findTableTags('<td colspan={n}>x</td>').map((f) => f.tag)).toEqual(['td']);
  expect(findTableTags('<th\n  scope="col"\n>x</th>').map((f) => f.line)).toEqual([1]);
});

test('findTableTags_WithComponentsOrElementsWithSimilarNames_ShouldFindNothing', () => {
  expect(findTableTags('<Table /><TableRow>x</TableRow><DataTable {rows} />')).toEqual([]);
  expect(findTableTags('<track src="a.vtt" /><time>1</time><template>x</template><textarea></textarea><thread-x>x</thread-x>')).toEqual([]);
});

test('findTableTags_WithTableTagMentionedInCommentsScriptsOrStrings_ShouldFindNothing', () => {
  const source = [
    '<!-- the old <table> is gone; <td> too -->',
    '<script lang="ts">',
    "  // <tr> per row",
    "  const html = '<table><tr><td>x</td></tr></table>';",
    '</script>',
    '<p title="<td>">{"<th>"}</p>',
    '<style>td { padding: 0 }</style>',
  ].join('\n');
  expect(findTableTags(source)).toEqual([]);
});

test('isTableCheckedPath_WithDataTableOwnerFiles_ShouldExemptOnlyThem', () => {
  expect(TABLE_OWNER_FILES).toEqual([
    'src/lib/components/layout/DataTable.svelte',
    'src/lib/components/layout/DataTableHeader.svelte',
    'src/lib/components/layout/DataTableCell.svelte',
  ]);
  for (const p of TABLE_OWNER_FILES) expect(isTableCheckedPath(p)).toBe(false);
  expect(isTableCheckedPath(PAGE)).toBe(true);
  expect(isTableCheckedPath('src/lib/components/layout/Tabs.svelte')).toBe(true);
  expect(isTableCheckedPath('src/lib/components/elements/Panel.svelte')).toBe(true);
});

test('isTableCheckedPath_WithSiblingOfADataTableFile_ShouldStillCheckIt', () => {
  expect(isTableCheckedPath('src/lib/components/layout/DataTableFooter.svelte')).toBe(true);
  expect(isTableCheckedPath('src/lib/components/layout/DataTableRows.svelte')).toBe(true);
  expect(isTableCheckedPath('src/lib/components/layout/DataTable.svelte.ts')).toBe(false);
});

test('findColours_WithHexColoursOfThreeFourSixAndEightDigits_ShouldFindEach', () => {
  const source = "const a = '#fff';\nconst b = '#FFFFFF';\nconst c = '#ffffff80';\nconst d = '#abcd';\n";
  expect(findColours('src/lib/util/x.ts', source).map((f) => `${f.line}:${f.text}:${f.kind}`)).toEqual([
    '1:#fff:hex',
    '2:#FFFFFF:hex',
    '3:#ffffff80:hex',
    '4:#abcd:hex',
  ]);
});

test('findColours_WithHexColoursInMarkup_ShouldFindEach', () => {
  const source = '<svg>\n  <path fill="#e1850e" />\n  <rect style="stroke: #333" />\n  <circle fill={on ? \'#0d6efd\' : \'#999999\'} />\n</svg>';
  expect(findColours(PAGE, source).map((f) => `${f.line}:${f.text}`)).toEqual(['2:#e1850e', '3:#333', '4:#0d6efd', '4:#999999']);
});

test('findColours_WithFunctionalColourStartingWithANumber_ShouldFindItInEitherSyntax', () => {
  const source = [
    "const a = 'rgb(0 0 0 / 5%)';",
    "const b = 'rgba(0, 0, 0, .5)';",
    "const c = 'hsl(214 50% 45%)';",
    "const d = `oklch(0.7 0.1 200)`;",
    "const e = 'hsla(0, 56%, 42%, 0.5)';",
  ].join('\n');
  const found = findColours('src/lib/util/x.ts', source);
  expect(found.map((f) => f.kind)).toEqual(['function', 'function', 'function', 'function', 'function']);
  expect(lines(found)).toEqual([1, 2, 3, 4, 5]);
});

test('findColours_WithFunctionalColourBuiltFromAToken_ShouldFindNothing', () => {
  expect(findColours('src/lib/util/x.ts', "const a = 'rgb(var(--black-rgb) / 5%)'; const b = 'color-mix(in srgb, var(--blue) 8%, transparent)';")).toEqual([]);
});

test('findColours_WithFunctionNameEndingInRgb_ShouldFindNothing', () => {
  expect(findColours('src/lib/util/x.ts', 'const a = toRgb(1, 2, 3); const b = parsergb(4);')).toEqual([]);
});

test('findColours_WithKeywordColourInCode_ShouldFindNothing', () => {
  expect(findColours('src/lib/util/x.ts', "const tone = 'red'; const s = 'white';")).toEqual([]);
  expect(findColours(PAGE, '<p class="red">white</p>')).toEqual([]);
});

const none = (source: string, path = 'src/lib/util/x.ts') => expect(findColours(path, source)).toEqual([]);

test('findColours_WithUrlFragmentOrIdThatIsValidHex_ShouldFindNothing', () => {
  none("const href = '#fade'; const u = '/vendors/5#add'; const h = { hash: '#cafe', id: '#beef' };");
  none('<a href="#fade">x</a><a href=\'#add\'>y</a><a xlink:href="#bad">z</a>', PAGE);
  none('<label for="#bad">x</label><div id="#fade">y</div>', PAGE);
  none("document.querySelector('#fade'); el.closest('#add'); document.getElementById('#bad');");
});

test('findColours_WithLocationHashComparisonOrGluedFragment_ShouldFindNothing', () => {
  none("if (location.hash === '#add') go(); if (location.hash !== '#fade') go(); location.hash = '#bad';");
  none('<a href="/vendors/{id}#add">x</a>', PAGE);
  none('const a = `/vendors/${id}#add`; const b = `${base}#fade`; const c = `${p(\'/x\')}#bad`;');
});

test('findColours_WithSvgReference_ShouldFindNothing', () => {
  none('<rect fill="url(#fade)" /><path style="fill: url(#add)" />', PAGE);
  none("const f = 'url(#bad)';");
});

test('findColours_WithHashGluedToWhatComesBeforeOrAfter_ShouldFindNothing', () => {
  none("const e = '&#169; &#xA9;'; const p = '/page#fade'; const s = 'a#bad'; const d = '##fff';");
  none("const a = '#fade-in'; const b = '#bad_id'; const c = '#abcdefg';");
});

test('findColours_WithRecordNumber_ShouldFindNothingUnlessEveryDigitIsTheSame', () => {
  none("const label = `Vendor Request #6264`; const other = 'Row #123456'; const n = '#17249';");
  none('<p>Vendor Request #6264 is waiting</p>', PAGE);
  expect(findColours('src/lib/util/x.ts', "const a = '#000'; const b = '#333'; const c = '#999999'; const d = '#00000000';").map((f) => f.text)).toEqual([
    '#000',
    '#333',
    '#999999',
    '#00000000',
  ]);
});

test('findColours_WithBareWordBeforeTheHash_ShouldStillFindTheColour', () => {
  const hexes = (source: string, path = 'src/lib/util/x.ts') => findColours(path, source).map((f) => f.text);
  expect(hexes("const t = 'fade to #ff0000';")).toEqual(['#ff0000']);
  expect(hexes("const c = { target: '#ff0000' };")).toEqual(['#ff0000']);
  expect(hexes('<i data-id="#fff">x</i>', PAGE)).toEqual(['#fff']);
  expect(hexes("const c = { userId: '#abc' };")).toEqual(['#abc']);
  expect(hexes("const g = { from: '#ffffff', to: '#000000' };")).toEqual(['#ffffff', '#000000']);
});

test('findColours_WithDigitsOnlyHexAfterAColourProperty_ShouldFindIt', () => {
  const hexes = (source: string, path = 'src/lib/util/x.ts') => findColours(path, source).map((f) => f.text);
  expect(hexes('<path fill="#336699" />', PAGE)).toEqual(['#336699']);
  expect(hexes('<path stroke="#123456" />', PAGE)).toEqual(['#123456']);
  expect(hexes('<p style="color: #123456">x</p>', PAGE)).toEqual(['#123456']);
  expect(hexes("const s = { background: '#123456', borderColor: 'x' };")).toEqual(['#123456']);
  expect(hexes("const label = `Vendor Request #123456`;")).toEqual([]);
});

test('findColours_WithFunctionalColourBuiltInATemplateOrColorSrgb_ShouldFindNothing', () => {
  const found = findColours('src/lib/util/x.ts', 'const a = `rgb(${r} 0 0)`; const b = `rgba(${r}, ${g}, ${b}, .5)`; const c = "color(srgb 1 0 0)"; const d = color(x);');
  expect(found.map((f) => f.text)).toEqual(['rgb(…)', 'rgba(…)', 'color(…)']);
});

test('findColours_WithSvelteBlockSyntax_ShouldFindNothing', () => {
  none('{#if a}<p>x</p>{/if}\n{#each rows as r}<i>{r}</i>{/each}\n{#await p}…{:then v}{v}{/await}\n{#key k}<b>x</b>{/key}\n{#snippet s()}<u>x</u>{/snippet}', PAGE);
});

test('findColours_WithColoursInAnyKindOfComment_ShouldFindNothing', () => {
  none("// the fallback is #fff\nconst a = 1; /* or rgba(0, 0, 0, .5) */\n/**\n * Was #0d6efd.\n */\nconst b = 2;");
  none('<!-- was #fff, now var(--white) -->\n<p>x</p>', PAGE);
  none('<script lang="ts">\n  // #fff\n  /* rgb(0 0 0 / 5%) */\n  let a = 1;\n</script>\n<p>x</p>', PAGE);
});

test('findColours_WithColoursInAStyleBlock_ShouldFindNothing', () => {
  none('<style>p { color: #fff; background: rgba(0, 0, 0, .1) }</style>', PAGE);
});

test('findColours_WithDoubleSlashInsideAString_ShouldStillFindTheColourAfterIt', () => {
  expect(findColours('src/lib/util/x.ts', "const u = 'https://x.test'; const c = '#fff';").map((f) => f.text)).toEqual(['#fff']);
});

test('isColourCheckedPath_WithGeneratedFile_ShouldNotReadIt', () => {
  expect(isColourCheckedPath('src/lib/gql/graphql.ts')).toBe(false);
  expect(isColourCheckedPath('src/lib/generated/operationRoles.ts')).toBe(false);
  expect(findColours('src/lib/gql/graphql.ts', "const a = '#fff';")).toEqual([]);
});

test('isColourCheckedPath_WithSvelteOrTsUnderSrc_ShouldCheckItAndNothingElse', () => {
  expect(isColourCheckedPath(PAGE)).toBe(true);
  expect(isColourCheckedPath('src/lib/util/a.ts')).toBe(true);
  expect(isColourCheckedPath('src/lib/a.svelte.ts')).toBe(true);
  expect(isColourCheckedPath('src/app.d.ts')).toBe(true);
  expect(isColourCheckedPath('src/global.css')).toBe(false);
  expect(isColourCheckedPath('scripts/a.ts')).toBe(false);
});

test('findColours_WithReasonedMarkerOnTheLineAbove_ShouldExcuseTheColourInCodeAndMarkup', () => {
  expect(findColours('src/lib/util/x.ts', "// design-colour: reviewed - the brand mark is a fixed external asset colour\nconst c = '#e1850e';")).toEqual([]);
  expect(findColours(PAGE, '<!-- design-colour: reviewed - printed receipts need a fixed black -->\n<p style="color: #000">x</p>')).toEqual([]);
});

test('findColours_WithMarkerWithoutAReason_ShouldFlagItAsBare', () => {
  const [f] = findColours('src/lib/util/x.ts', "// design-colour: reviewed\nconst c = '#e1850e';");
  expect(f).toMatchObject({ line: 2, text: '#e1850e', bareMarker: true });
  expect(findColours(PAGE, '<!-- design-colour: reviewed - -->\n<p style="color: #000">x</p>')[0].bareMarker).toBe(true);
});

test('findColours_WithMarkerTwoLinesAboveOrForAnotherRule_ShouldStillFindTheColour', () => {
  expect(findColours('src/lib/util/x.ts', "// design-colour: reviewed - why\n\nconst c = '#e1850e';")).toHaveLength(1);
  expect(findColours('src/lib/util/x.ts', "// native-control: reviewed - why\nconst c = '#e1850e';")).toHaveLength(1);
  expect(findColours('src/lib/util/x.ts', "// design-colour: reviewed - why\nconst a = '#111'; const b = 1;\nconst c = '#e1850e';").map((f) => f.line)).toEqual([3]);
});

test('findCssColours_WithReviewedMarker_ShouldExcuseOnlyWhenItHasAReason', () => {
  expect(findCssColours('/* design-colour: reviewed - print stylesheet needs a literal */\n.a { color: #000; }')).toEqual([]);
  expect(findCssColours('/* design-colour: reviewed */\n.a { color: #000; }')[0].bareMarker).toBe(true);
});

test('findCssColours_WithColourOutsideRoot_ShouldFindItWithItsLine', () => {
  const css = '.a {\n  color: #fff;\n  border: 1px solid rgba(0, 0, 0, 0.3);\n  background: hsl(214, 50%, 45%);\n}\n';
  expect(findCssColours(css).map((f) => `${f.line}:${f.text}:${f.kind}`)).toEqual(['2:#fff:hex', '3:rgba(…):function', '4:hsl(…):function']);
});

test('findCssColours_WithDigitsOnlyHex_ShouldFindIt', () => {
  expect(findCssColours('.a { border: 2px solid #449; color: #444 }').map((f) => f.text)).toEqual(['#449', '#444']);
});

test('findCssColours_WithColourKeywordAsAValue_ShouldFindIt', () => {
  const css = '.a { color: white; }\n.b { background: tan; border-color: Gray }\n';
  expect(findCssColours(css).map((f) => `${f.line}:${f.text}:${f.kind}`)).toEqual(['1:white:keyword', '2:tan:keyword', '2:Gray:keyword']);
});

test('findCssColours_WithColoursInsideRoot_ShouldFindNothing', () => {
  const css = ':root {\n  --white: #ffffff;\n  --shadow: 0 1px 2px rgba(0, 0, 0, 0.2);\n  --muted: gray;\n}\n.a { color: var(--white); }\n';
  expect(findCssColours(css)).toEqual([]);
});

test('findCssColours_WithRootFollowedByACombinator_ShouldReadItAsARuleForElements', () => {
  const css = [
    ':root[data-theme="dark"] .panel { background: #101010; }',
    ':root .panel { color: #fff }',
    ':root > body { color: #123456 }',
    ':root>body { color: #654321 }',
    ':root, .dark { --accent: #abcdef; }',
  ].join('\n');
  expect(findCssColours(css).map((f) => `${f.line}:${f.text}`)).toEqual(['1:#101010', '2:#fff', '3:#123456', '4:#654321', '5:#abcdef']);
});

test('findCssColours_WithOtherDeclarationsOrNestedRulesInsideRoot_ShouldReadThem', () => {
  expect(findCssColours(':root { color: #123; }').map((f) => f.text)).toEqual(['#123']);
  expect(findCssColours(':root { .nested { color: #fff } }').map((f) => f.text)).toEqual(['#fff']);
  expect(findCssColours(':root { .nested { --x: #fff } }').map((f) => f.text)).toEqual(['#fff']);
  expect(findCssColours(':root[data-theme="dark"] { --x: #101010; color: #123456; --y: rgb(0 0 0 / 5%) }').map((f) => f.text)).toEqual(['#123456']);
});

test('findCssColours_WithCompoundRootWithACommaInsideNot_ShouldTreatItAsOneTokenSelector', () => {
  expect(findCssColours(':root:not(.a, .b) { --x: #fff; }')).toEqual([]);
  expect(findCssColours(':root.dark, :root[data-theme="dark"] { --x: #fff; }')).toEqual([]);
});

test('findCssColours_WithRootVariantsOrRootInsideMedia_ShouldTreatThemAsTokenScope', () => {
  const css = [
    ':root[data-theme="dark"] { --white: #111; }',
    ':root:not([data-theme="light"]) { --white: #222; }',
    '@media (prefers-color-scheme: dark) {',
    '  :root { --white: #333; }',
    '  .a { color: #444; }',
    '}',
  ].join('\n');
  expect(findCssColours(css).map((f) => `${f.line}:${f.text}`)).toEqual(['5:#444']);
});

test('findCssColours_WithTokenDefinedOutsideRoot_ShouldFindTheColour', () => {
  expect(findCssColours('.card { --accent: #123456; }').map((f) => f.text)).toEqual(['#123456']);
});

test('findCssColours_WithSelectorIdThatIsValidHex_ShouldFindNothing', () => {
  expect(findCssColours('#fade { color: var(--black); }\n.a #bad, .b#add { margin: 0 }\na[href="#cafe"] { color: var(--blue) }')).toEqual([]);
});

test('findCssColours_WithUrlHashReference_ShouldFindNothing', () => {
  expect(findCssColours('.a { fill: url(#fade); mask: url("#bad") }')).toEqual([]);
});

test('findCssColours_WithTokensNonColourKeywordsOrWordsContainingAColourName_ShouldFindNothing', () => {
  const css = [
    '.a { color: var(--white); background: var(--white, var(--lightGray)); }',
    '.b { white-space: nowrap; border: 1px solid transparent; color: inherit; fill: currentColor; }',
    '.c { filter: grayscale(100%); transform: tan(1deg); animation: blue-pulse 1s; }',
    '.d { font-family: "Gray Sans", sans-serif; content: "white #fff rgb(0 0 0)"; }',
  ].join('\n');
  expect(findCssColours(css)).toEqual([]);
});

test('findCssColours_WithBracesInCommentsOrStrings_ShouldNotConfuseTheBlocks', () => {
  const css = '/* .x { color: #fff; } */\n.a { content: "}"; color: var(--black); /* } rgba(0,0,0,.5) */ }\n.b { color: #abc; }\n';
  expect(findCssColours(css).map((f) => `${f.line}:${f.text}`)).toEqual(['3:#abc']);
});

test('findCssColours_WithMissingSemicolonMultiLineValueOrSemicolonInUrl_ShouldReadTheDeclaration', () => {
  expect(findCssColours('.a { color: #fff }').map((f) => f.text)).toEqual(['#fff']);
  expect(findCssColours('.a {\n  box-shadow: 0 0 1px var(--black),\n    0 0 2px rgba(0, 0, 0, 0.5);\n}').map((f) => `${f.line}:${f.text}`)).toEqual(['3:rgba(…)']);
  expect(findCssColours('.a { background: url(data:image/png;base64,iVBORw0K); color: #fff }').map((f) => f.text)).toEqual(['#fff']);
});

test('findCssColours_WithRuleAfterARootBlock_ShouldReadIt', () => {
  expect(findCssColours(':root { --a: #111; }\n.x { color: #222; }\n:root { --b: #333; }\n.y { color: #444; }').map((f) => `${f.line}:${f.text}`)).toEqual([
    '2:#222',
    '4:#444',
  ]);
});

test('findCssColours_WithTheRealStylesheet_ShouldFindNoColourOutsideRoot', () => {
  const tokens = readFileSync(resolve(import.meta.dir, '../src/lib/styles/tokens.css'), 'utf8');
  const elements = readFileSync(resolve(import.meta.dir, '../src/lib/styles/elements.css'), 'utf8');
  expect(findCssColours(`${tokens}\n${elements}`)).toEqual([]);
  // WHY: proves :root is what exempts the tokens, not that they hold no colour.
  expect(tokens).toMatch(/--ink:\s*#1f2b29/);
});

describe('ratchetCssColours', () => {
  const css = '.a {\n  color: #fff;\n}\n.b {\n  color: rgba(0, 0, 0, 0.5);\n}\n.c {\n  color: var(--black);\n}\n';

  test('ratchetCssColours_WithColourOnAChangedLine_ShouldFailItAndWarnOnTheRest', () => {
    const r = ratchetCssColours(css, new Set([5]));
    expect(r.all).toHaveLength(2);
    expect(r.failing.map((f) => f.line)).toEqual([5]);
    expect(r.existing.map((f) => f.line)).toEqual([2]);
  });

  test('ratchetCssColours_WithFileTheDiffDoesNotMention_ShouldOnlyWarn', () => {
    const r = ratchetCssColours(css, undefined);
    expect(r.failing).toEqual([]);
    expect(r.existing).toHaveLength(2);
  });

  test('ratchetCssColours_WithNewFile_ShouldFailEveryColour', () => {
    expect(ratchetCssColours(css, null).failing).toHaveLength(2);
  });

  test('ratchetCssColours_WithChangedLineWithoutAColour_ShouldFailNothing', () => {
    expect(ratchetCssColours(css, new Set([8])).failing).toEqual([]);
  });

  test('ratchetCssColours_WithDeletionNextToAColour_ShouldNotFailTheColour', () => {
    const diff = ['+++ b/src/global.css', '@@ -4 +3,0 @@', '-  margin: 0;'].join('\n');
    const css2 = '.a {\n  color: #fff;\n}\n.b {\n  color: rgba(0, 0, 0, 0.5);\n}\n';
    const added = parseChangedLines(diff, false).get('src/global.css');
    expect(ratchetCssColours(css2, added).failing).toEqual([]);
    const touching = parseChangedLines('+++ b/src/global.css\n@@ -2 +1,0 @@\n-  margin: 0;', true).get('src/global.css');
    expect(ratchetCssColours(css2, touching).failing.map((f) => f.line)).toEqual([2]);
  });

  test('ratchetCssColours_WithRealDiffOfGlobalCss_ShouldFailTheAddedColour', () => {
    const diff = [
      'diff --git a/src/global.css b/src/global.css',
      '--- a/src/global.css',
      '+++ b/src/global.css',
      '@@ -4,0 +5,1 @@',
      '+  color: rgba(0, 0, 0, 0.5);',
    ].join('\n');
    const changed = parseChangedLines(diff).get('src/global.css');
    expect(changed).toBeDefined();
    expect(ratchetCssColours(css, changed).failing.map((f) => f.line)).toEqual([5]);
  });
});

describe('checkTree', () => {
  const tree = (sources: Record<string, string>) => checkTree(new Map(Object.entries(sources)));
  const OK = '<p class="muted">fine</p>';

  test('checkTree_WithCleanTree_ShouldFindNothing', () => {
    const r = tree({ [PAGE]: OK, 'src/lib/util/a.ts': 'export const a = 1;' });
    expect(r).toMatchObject({ failing: 0, styleTags: [], tableTags: [], colours: [], files: 2 });
  });

  test('checkTree_WithEachRuleBroken_ShouldCountEachAndFailAll', () => {
    const r = tree({
      'src/lib/a.svelte': '<style>p{}</style>',
      'src/lib/b.svelte': '<table><tr><td>x</td></tr></table>',
      'src/lib/c.ts': "export const c = '#fff';",
      'src/lib/d.svelte': '<p fill="rgb(0 0 0 / 5%)">x</p>',
    });
    expect(r.styleTags.map((f) => f.path)).toEqual(['src/lib/a.svelte']);
    expect(r.tableTags.map((f) => `${f.path}:${f.tag}`)).toEqual(['src/lib/b.svelte:table', 'src/lib/b.svelte:tr', 'src/lib/b.svelte:td']);
    expect(r.colours.map((f) => `${f.path}:${f.text}`)).toEqual(['src/lib/c.ts:#fff', 'src/lib/d.svelte:rgb(…)']);
    expect(r.failing).toBe(1 + 3 + 2);
  });

  test('checkTree_WithTableMarkupInDataTableOwnerFiles_ShouldFailNothing', () => {
    const sources: Record<string, string> = {};
    for (const p of TABLE_OWNER_FILES) sources[p] = '<table><thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>';
    expect(tree(sources).failing).toBe(0);
  });

  test('checkTree_WithCommentsMentioningEveryBannedThing_ShouldFailNothing', () => {
    const r = tree({
      [PAGE]: '<!-- no <style>, no <table>/<td>, no #fff -->\n<script lang="ts">\n  // <style> <tr> #fff rgba(0, 0, 0, .5)\n  let a = 1;\n</script>\n<p>x</p>',
    });
    expect(r.failing).toBe(0);
  });

  test('checkTree_WithFilesOtherThanSvelteOrTs_ShouldNotReadThem', () => {
    expect(tree({ 'src/global.css': 'p { color: #fff }', 'README.md': '<style>' }).files).toBe(0);
  });
});

describe('validateDesignRules', () => {
  const repo = resolve(import.meta.dir, '..');

  const run = (opts: { args?: string[]; ci?: boolean; git?: boolean; mutate?: (dir: string) => void; afterCommit?: (dir: string) => void } = {}) => {
    const dir = mkdtempSync(join(tmpdir(), 'design-rules-'));
    try {
      cpSync(join(repo, 'scripts'), join(dir, 'scripts'), { recursive: true });
      cpSync(join(repo, 'src'), join(dir, 'src'), { recursive: true });
      mkdirSync(join(dir, 'src/lib/pages'), { recursive: true });
      opts.mutate?.(dir);
      const env: Record<string, string | undefined> = { ...process.env, CI: opts.ci ? '1' : '' };
      if (opts.git) {
        const git = (...args: string[]) =>
          Bun.spawnSync(['git', '-c', 'user.email=a@b.c', '-c', 'user.name=t', ...args], { cwd: dir, stdout: 'pipe', stderr: 'pipe' });
        git('init', '-q');
        git('add', '-A');
        git('commit', '-q', '-m', 'base');
        env.RATCHET_CHECK_BASE = git('rev-parse', 'HEAD').stdout.toString().trim();
        opts.afterCommit?.(dir);
      }
      const out = Bun.spawnSync([process.execPath, 'run', join(dir, 'scripts/validate-design-rules.ts'), ...(opts.args ?? [])], {
        cwd: dir,
        env,
        stdout: 'pipe',
        stderr: 'pipe',
      });
      return { code: out.exitCode, text: `${out.stdout.toString()}${out.stderr.toString()}` };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  const append = (dir: string, file: string, text: string) => writeFileSync(join(dir, file), readFileSync(join(dir, file), 'utf8') + text);

  test('validateDesignRules_WithTheTreeAsItStands_ShouldExitZero', () => {
    const { code, text } = run();
    expect(code).toBe(0);
    expect(text).toContain('0 <style> tags, 0 raw table tags, 0 colour values outside tokens');
  });

  test('validateDesignRules_WithRealStyleTag_ShouldExitOneNamingFileAndLine', () => {
    const { code, text } = run({
      mutate: (dir) => writeFileSync(join(dir, 'src/lib/pages/probe.svelte'), '<p>x</p>\n<style>\n  p { color: var(--black) }\n</style>\n'),
    });
    expect(code).toBe(1);
    expect(text).toContain('::error file=src/lib/pages/probe.svelte,line=2::[design-style-tag]');
  });

  test('validateDesignRules_WithRawTable_ShouldExitOneAndPointAtDataTable', () => {
    const { code, text } = run({
      mutate: (dir) => writeFileSync(join(dir, 'src/lib/pages/probe.svelte'), '<table>\n  <tr><td>x</td></tr>\n</table>\n'),
    });
    expect(code).toBe(1);
    expect(text).toContain('::error file=src/lib/pages/probe.svelte,line=1::[design-raw-table] raw <table> - use DataTable');
    expect(text).toContain('3 raw table tags');
  });

  test('validateDesignRules_WithColourLiteralInATsFile_ShouldExitOne', () => {
    const { code, text } = run({
      mutate: (dir) => writeFileSync(join(dir, 'src/lib/util/probe.ts'), "// was #fff\nexport const tint = '#e1850e';\n"),
    });
    expect(code).toBe(1);
    expect(text).toContain('::error file=src/lib/util/probe.ts,line=2::[design-colour] colour #e1850e outside a token');
  });

  test('validateDesignRules_WithCommentsMentioningAStyleTagTableAndColour_ShouldExitZero', () => {
    const { code } = run({
      mutate: (dir) =>
        writeFileSync(
          join(dir, 'src/lib/pages/probe.svelte'),
          '<!-- no <style>, no <table>, was #fff -->\n<script lang="ts">\n  // zero <style>; <td> is DataTable; rgba(0, 0, 0, .5)\n  let a = 1;\n</script>\n<p>x</p>\n',
        ),
    });
    expect(code).toBe(0);
  });

  // WHY: the real stylesheet has no colour outside :root, so the ratchet's warning path needs one
  // planted in the base commit.
  const withExisting = (dir: string) =>
    append(dir, 'src/lib/styles/elements.css', '\n.design-rules-existing {\n  margin: 0;\n  color: #123456;\n}\n');

  test('validateDesignRules_WithExistingColourOutsideRootInGlobalCss_ShouldOnlyWarnAndListItWithDetail', () => {
    const quiet = run({ git: true, mutate: withExisting });
    expect(quiet.code).toBe(0);
    expect(quiet.text).not.toContain('::warning');
    expect(quiet.text).toContain('0 on changed lines (failing)');
    expect(quiet.text).toContain('Run with --detail to list them.');
    const detail = run({ git: true, args: ['--detail'], mutate: withExisting });
    expect(detail.code).toBe(0);
    expect(detail.text).toContain('::warning file=src/lib/styles/elements.css');
    expect(detail.text).not.toContain('Run with --detail');
  });

  test('validateDesignRules_WithColourAddedToGlobalCssOnAChangedLine_ShouldExitOne', () => {
    const { code, text } = run({
      git: true,
      afterCommit: (dir) => append(dir, 'src/lib/styles/elements.css', '\n.design-rules-probe {\n  color: #123456;\n}\n'),
    });
    expect(code).toBe(1);
    expect(text).toMatch(/::error file=src\/lib\/styles\/elements\.css,line=\d+::\[design-colour\] colour #123456 outside a :root token on a changed line/);
  });

  test('validateDesignRules_WithDeletionNextToAnExistingGlobalCssColour_ShouldNotFailIt', () => {
    const { code, text } = run({
      git: true,
      mutate: withExisting,
      afterCommit: (dir) => {
        const file = join(dir, 'src/lib/styles/elements.css');
        const css = readFileSync(file, 'utf8');
        const lines = css.split('\n');
        const colours = new Set(findCssColours(css).map((f) => f.line));
        const above = [...colours].map((n) => n - 1).find((n) => !colours.has(n) && /^\s+[\w-]+:[^{}]*;\s*$/.test(lines[n - 1]));
        expect(above).toBeDefined();
        lines.splice((above as number) - 1, 1);
        writeFileSync(file, lines.join('\n'));
      },
    });
    expect(text).toContain('0 on changed lines (failing)');
    expect(code).toBe(0);
  });

  test('validateDesignRules_WithReviewedMarkerInGlobalCss_ShouldLetTheColourThroughOnlyWithAReason', () => {
    const add = (marker: string) => (dir: string) => append(dir, 'src/lib/styles/elements.css', `\n.design-rules-probe {\n  ${marker}\n  color: #123456;\n}\n`);
    expect(run({ git: true, afterCommit: add('/* design-colour: reviewed - a printed receipt needs a fixed black */') }).code).toBe(0);
    const bare = run({ git: true, afterCommit: add('/* design-colour: reviewed */') });
    expect(bare.code).toBe(1);
    expect(bare.text).toContain('has no reason - write <!-- design-colour: reviewed - <why no token can do this> -->');
  });

  test('validateDesignRules_WithTokenAddedInsideRoot_ShouldExitZero', () => {
    const { code } = run({
      git: true,
      afterCommit: (dir) => append(dir, 'src/lib/styles/tokens.css', '\n:root {\n  --design-rules-probe: #123456;\n}\n'),
    });
    expect(code).toBe(0);
  });

  test('validateDesignRules_WithoutABaseCommit_ShouldSkipTheRatchetLocallyAndFailInCi', () => {
    const local = run();
    expect(local.text).toContain('no base commit found');
    expect(local.code).toBe(0);
    const ci = run({ ci: true });
    expect(ci.text).toContain('CI requires a base commit');
    expect(ci.code).toBe(1);
  });
});
