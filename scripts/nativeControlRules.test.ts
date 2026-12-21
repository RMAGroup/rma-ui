/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { countNativeControls, findNativeControls, isCheckedPath, maskNonMarkup, maskStrings } from './nativeControlRules';

const PAGE = 'src/lib/pages/test-shipments/TestShipmentsPage.svelte';
const tags = (source: string) => findNativeControls(PAGE, source).map((f) => `${f.line}:${f.tag}`);

describe('isCheckedPath', () => {
  test('isCheckedPath_WithSvelteFileUnderSrcOutsideTheWrappers_ShouldApply', () => {
    expect(isCheckedPath('src/lib/pages/test-shipments/TestShipmentsPage.svelte')).toBe(true);
    expect(isCheckedPath('src/lib/components/layout/Tabs.svelte')).toBe(true);
    expect(isCheckedPath('src/lib/components/elements/Button.svelte')).toBe(false);
    expect(isCheckedPath('src/lib/components/elements/nested/Thing.svelte')).toBe(false);
  });

  test('isCheckedPath_WithPathThatIsNotASvelteFileUnderSrc_ShouldIgnoreIt', () => {
    expect(isCheckedPath('src/lib/reactiveQueryHandlers/a.svelte.ts')).toBe(false);
    expect(isCheckedPath('scripts/Thing.svelte')).toBe(false);
    expect(isCheckedPath('src/app.html')).toBe(false);
  });

  test('isCheckedPath_WithDataTableOwnFilesInLayout_ShouldExemptThem', () => {
    expect(isCheckedPath('src/lib/components/layout/DataTable.svelte')).toBe(false);
    expect(isCheckedPath('src/lib/components/layout/DataTableCell.svelte')).toBe(false);
    expect(isCheckedPath('src/lib/components/layout/DataTableHeader.svelte')).toBe(false);
  });

  test('isCheckedPath_WithDataTableNamedFileOutsideLayout_ShouldStillApply', () => {
    expect(isCheckedPath('src/lib/pages/test-shipments/DataTableWrapper.svelte')).toBe(true);
    expect(isCheckedPath('src/lib/components/layout/nested/DataTable.svelte')).toBe(true);
    expect(isCheckedPath('src/lib/components/layout/MyDataTable.svelte')).toBe(true);
  });
});

describe('findNativeControls', () => {
  test('findNativeControls_WithEachOfTheSevenNativeTags_ShouldFlagEveryOne', () => {
    const source = [
      '<button>a</button>',
      '<a href="/x">x</a>',
      '<input />',
      '<select></select>',
      '<textarea></textarea>',
      '<option>x</option>',
      '<table><tr><td>1</td></tr></table>',
    ].join('\n');
    expect(tags(source)).toEqual(['1:button', '2:a', '3:input', '4:select', '5:textarea', '6:option', '7:table']);
  });

  test('findNativeControls_WithRawAnchor_ShouldReportItAsA', () => {
    const source = '<p>see</p>\n<a href="/test-shipments" class="x">Test Shipments</a>';
    expect(findNativeControls(PAGE, source)).toEqual([{ tag: 'a', line: 2, endLine: 2 }]);
  });

  test('findNativeControls_WithTagsThatOnlyStartWithA_ShouldNotReportThem', () => {
    expect(tags('<abbr title="x">x</abbr>\n<article>y</article>\n<aside>z</aside>\n<address>w</address>')).toEqual([]);
  });

  test('findNativeControls_WithMultiLineTable_ShouldReportOneTableSpanningItsLines', () => {
    const source = '<table>\n  <thead><tr><th>A</th></tr></thead>\n  <tbody><tr><td>1</td></tr></tbody>\n</table>\n<p>after</p>';
    expect(findNativeControls(PAGE, source)).toEqual([{ tag: 'table', line: 1, endLine: 4 }]);
  });

  test('findNativeControls_WithTableInDataTableOwnFile_ShouldReportNothing', () => {
    const source = '<table>\n<tr><td><a href="/x">x</a></td></tr>\n</table>\n<button>sort</button>';
    expect(findNativeControls('src/lib/components/layout/DataTable.svelte', source)).toEqual([]);
    expect(findNativeControls('src/lib/components/layout/DataTableCell.svelte', source)).toEqual([]);
  });

  test('findNativeControls_WithTableInAnotherLayoutFile_ShouldReportIt', () => {
    expect(findNativeControls('src/lib/components/layout/Tabs.svelte', '<table></table>')).toHaveLength(1);
  });

  test('findNativeControls_WithCapitalisedComponents_ShouldNeverMatch', () => {
    expect(tags('<Button>a</Button>\n<TextInput />\n<Selector />\n<Textarea />\n<input-group />\n<Link href="/">x</Link>\n<DataTable />')).toEqual([]);
  });

  test('findNativeControls_WithMultiLineOpeningTagHoldingArrowFunction_ShouldReadOneElement', () => {
    const source = '<button\n  type="button"\n  onclick={() => go(1)}\n  class="x"\n>\n  Go\n</button>\n<p>after</p>';
    expect(findNativeControls(PAGE, source)).toEqual([{ tag: 'button', line: 1, endLine: 7 }]);
  });

  test('findNativeControls_WithControlMentionedInCommentOrScript_ShouldReportNothing', () => {
    const source = [
      '<script lang="ts">',
      '  // a raw <button> would be wrong here',
      "  const s = '<input>';",
      '</script>',
      '<!-- <button> in a comment -->',
      '<p>text</p>',
    ].join('\n');
    expect(tags(source)).toEqual([]);
  });

  test('findNativeControls_WithScriptAndCommentsAbove_ShouldKeepLineNumbers', () => {
    const source = '<script>\n  let a = 1;\n</script>\n<!-- x\n y -->\n<button>go</button>';
    expect(tags(source)).toEqual(['6:button']);
  });

  test('findNativeControls_WithFileInElementsDirectory_ShouldExemptIt', () => {
    expect(findNativeControls('src/lib/components/elements/Button.svelte', '<button>x</button>')).toEqual([]);
  });

  test('findNativeControls_WithFileInLayoutDirectory_ShouldNotExemptIt', () => {
    expect(findNativeControls('src/lib/components/layout/Tabs.svelte', '<button>x</button>')).toHaveLength(1);
  });

  test('findNativeControls_WithReviewedComment_ShouldStillReportTheControl', () => {
    for (const comment of ['<!-- native-control: reviewed - tab strip, no wrapper has a tab role -->', '<!-- native-control: reviewed -->']) {
      expect(findNativeControls(PAGE, `${comment}\n<button>x</button>`)).toEqual([{ tag: 'button', line: 2, endLine: 2 }]);
    }
  });

  test('findNativeControls_WithEveryControlOfAMultiLineSource_ShouldReportAllWithTheirSpans', () => {
    const source = [
      '<div>',
      '  <button',
      '    type="button"',
      '    onclick={o.save}',
      '  >',
      '    Save',
      '  </button>',
      '  <input value={x} />',
      '</div>',
    ].join('\n');
    expect(findNativeControls(PAGE, source)).toEqual([
      { tag: 'button', line: 2, endLine: 7 },
      { tag: 'input', line: 8, endLine: 8 },
    ]);
  });

  test('findNativeControls_WithQuotedAttributeValueMentioningAControl_ShouldReportNothing', () => {
    expect(tags('<Tooltip text="use a <button> here" />\n<Foo title=\'<input>\' />')).toEqual([]);
  });

  test('findNativeControls_WithStringLiteralInsideExpression_ShouldReportNothing', () => {
    expect(tags("<p>{'<button>'}</p>\n<p>{label ?? \"<input>\"}</p>\n<p>{`<select>`}</p>")).toEqual([]);
    expect(tags("{@html '<button>x</button>'}")).toEqual([]);
  });

  test('findNativeControls_WithStringInsideAttributeExpression_ShouldReportNothing', () => {
    expect(tags("<Foo title={'<button>'} onclick={() => say('<input>')} />")).toEqual([]);
  });

  test('findNativeControls_WithRealControlNextToMentionsAndProseApostrophes_ShouldFindOnlyTheReal', () => {
    const source = "<p>don't press it's <b>x</b></p>\n<Foo title=\"<button>\" />\n<button>real</button>\n<p>isn't</p>";
    expect(tags(source)).toEqual(['3:button']);
  });

  test('findNativeControls_WithApostropheInLineCommentInsideHandler_ShouldStillFindLaterControls', () => {
    const source = [
      '<Button',
      '  onclick={(e) => {',
      "    // don't let the row click fire",
      '    e.stopPropagation();',
      '  }}',
      '>Go</Button>',
      '<button onclick={save}>Save</button>',
      '<input value={x} />',
    ].join('\n');
    expect(tags(source)).toEqual(['7:button', '8:input']);
  });

  test('findNativeControls_WithRegexLiteralContainingAQuote_ShouldSkipItAsText', () => {
    expect(tags("<p>{x.replace(/'/g, '')}</p>\n<button>b</button>")).toEqual(['2:button']);
    expect(tags('<Foo onclick={() => s.split(/["\']/)} />\n<input />')).toEqual(['2:input']);
    expect(tags('<Foo onclick={() => /[/\']/.test(s)} />\n<input />')).toEqual(['2:input']);
  });

  test('findNativeControls_WithBlockCommentHoldingApostropheInsideExpression_ShouldSkipIt', () => {
    expect(tags("<Foo onclick={() => { /* don't */ go(); }} />\n<button>b</button>")).toEqual(['2:button']);
    expect(tags("<Foo onclick={() => {\n /* don't\n still comment */ go();\n}} />\n<button>b</button>")).toEqual(['5:button']);
  });

  test('findNativeControls_WithControlMentionedInCommentInsideExpression_ShouldReportNothing', () => {
    expect(tags('<Foo onclick={() => { // use <button> instead\n go(); }} />')).toEqual([]);
    expect(tags('<Foo onclick={() => { /* <input> */ go(); }} />')).toEqual([]);
  });

  test('findNativeControls_WithApostropheInUnquotedAttributeValue_ShouldTreatItAsACharacter', () => {
    expect(tags("<Foo title=it's value=x />\n<button>b</button>")).toEqual(['2:button']);
    expect(tags("<button title=it's>x</button>\n<p>don't</p>")).toEqual(['1:button']);
  });

  test('findNativeControls_WithQuoteThatHasNoPartnerOnItsLine_ShouldNeverBlankTheRestOfTheFile', () => {
    expect(tags("<Foo onclick={() => say(it's)} />\n<button>b</button>\n<p>it's</p>\n<input />")).toEqual(['2:button', '4:input']);
    expect(tags('<Foo a={"unterminated} />\n<button>b</button>')).toEqual(['2:button']);
  });

  test('findNativeControls_WithQuoteStringsAndBacktickString_ShouldEndOnlyTheBacktickPastItsLine', () => {
    expect(tags("<Foo a={'x} b={\"y} />\n<button>b</button>")).toEqual(['2:button']);
    expect(tags('<Foo t={`a\n<button>\nb`} />\n<input />')).toEqual(['4:input']);
  });

  test('findNativeControls_WithQuotedAttributeSpanningLinesOrHoldingSameQuoteExpression_ShouldMaskIt', () => {
    expect(tags('<Foo class="a\n b" />\n<button>x</button>')).toEqual(['3:button']);
    expect(tags('<Foo class="{ok ? "a" : "b"}" />\n<button>x</button>')).toEqual(['2:button']);
  });

  test('findNativeControls_WithStringHoldingAUrl_ShouldTreatItAsAStringNotAComment', () => {
    expect(tags("<Foo onclick={() => open('https://x.test/y')} />\n<button>b</button>")).toEqual(['2:button']);
  });

  test('findNativeControls_WithDivisionOrBlockClose_ShouldNotReadARegex', () => {
    expect(tags("<p>{a / b} it's {c / d}</p>\n<button>x</button>")).toEqual(['2:button']);
    expect(tags('{#if a}<p>x</p>{/if}</div>\n<button>b</button>\n{#each xs as x}<i>{x}</i>{/each}<input />')).toEqual(['2:button', '3:input']);
  });

  test('findNativeControls_WithSvelteBlockHavingItsOwnExpression_ShouldReadItLikeAnyOther', () => {
    const source = "{#each rows as r (r.id)}\n  <Foo onclick={() => say('it\\'s')} />\n  <button>{r.name}</button>\n{/each}";
    expect(tags(source)).toEqual(['3:button']);
  });

  test('findNativeControls_WithOptionInsideSelect_ShouldReportNothing', () => {
    const source = '<Select value={v} onchange={(x) => (v = x)}>\n  <option value="a">A</option>\n  {#each xs as x}<option>{x}</option>{/each}\n</Select>';
    expect(tags(source)).toEqual([]);
  });

  test('findNativeControls_WithOptionAfterSelectCloses_ShouldReportIt', () => {
    expect(tags('<Select value={v}>\n<option>a</option>\n</Select>\n<option>b</option>')).toEqual(['4:option']);
  });

  test('findNativeControls_WithSelfClosingSelect_ShouldNotOpenAScope', () => {
    expect(tags('<Select value={v} />\n<option>b</option>')).toEqual(['2:option']);
  });

  test('findNativeControls_WithRawSelectHoldingOptions_ShouldReportTheSelect', () => {
    expect(tags('<select>\n<option>a</option>\n</select>').slice(0, 1)).toEqual(['1:select']);
  });

  test('findNativeControls_WithOptionInSnippetRenderedInsideSelect_ShouldReportNothing', () => {
    const source = [
      '<Select value={v}>',
      '  {@render choices()}',
      '</Select>',
      '{#snippet choices()}',
      '  <option value="a">A</option>',
      '  <option value="b">B</option>',
      '{/snippet}',
    ].join('\n');
    expect(tags(source)).toEqual([]);
  });

  test('findNativeControls_WithSnippetDefinedBeforeTheSelectThatRendersIt_ShouldReportNothing', () => {
    const source = '{#snippet choices()}<option>a</option>{/snippet}\n<Select value={v}>{@render choices()}</Select>';
    expect(tags(source)).toEqual([]);
  });

  test('findNativeControls_WithOptionInSnippetNotRenderedInsideSelect_ShouldReportIt', () => {
    const source = '{#snippet choices()}\n<option>a</option>\n{/snippet}\n<p>{@render choices()}</p>\n<Select value={v}>{@render other()}</Select>';
    expect(tags(source)).toEqual(['2:option']);
  });
});

describe('maskStrings', () => {
  test('maskStrings_WithQuotedValuesAndExpressionStrings_ShouldKeepLengthNewlinesAndQuotes', () => {
    const source = '<Foo a="x\ny" b={\'<button>\'} />\n<p>{`t`}</p>';
    const masked = maskStrings(maskNonMarkup(source));
    expect(masked.length).toBe(source.length);
    expect(masked.split('\n').length).toBe(source.split('\n').length);
    expect(masked).not.toContain('button');
    expect(masked).toContain('a="');
  });
});

describe('countNativeControls', () => {
  test('countNativeControls_WithOptionsInsideSelect_ShouldReportThemSeparately', () => {
    const source = '<Select value={v}><option>a</option><option>b</option></Select>\n<button>x</button>';
    const r = countNativeControls(PAGE, source);
    expect(r.sanctionedOptions).toBe(2);
    expect(r.counts.option).toBe(0);
    expect(r.total).toBe(1);
  });

  test('countNativeControls_WithAnchorsAndTables_ShouldCountThem', () => {
    const r = countNativeControls(PAGE, '<a href="/">x</a>\n<a href="/y">y</a>\n<table></table>');
    expect(r.counts.a).toBe(2);
    expect(r.counts.table).toBe(1);
    expect(r.total).toBe(3);
  });

  test('countNativeControls_WithDataTableOwnFile_ShouldCountNothing', () => {
    const r = countNativeControls('src/lib/components/layout/DataTable.svelte', '<table></table>\n<a href="/">x</a>');
    expect(r.total).toBe(0);
  });
});

describe('maskNonMarkup', () => {
  test('maskNonMarkup_WithScriptAndComment_ShouldKeepLengthAndNewlines', () => {
    const source = '<script>\nlet a;\n</script>\n<!--\nx\n-->\n<p>y</p>';
    const masked = maskNonMarkup(source);
    expect(masked.length).toBe(source.length);
    expect(masked.split('\n').length).toBe(source.split('\n').length);
    expect(masked).toContain('<p>y</p>');
  });
});
