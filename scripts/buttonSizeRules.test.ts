/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { countOversizedButtons, findOversizedButtons, isCheckedPath } from './buttonSizeRules';

const PAGE = 'src/lib/pages/test-shipments/TestShipmentsPage.svelte';
const lines = (source: string, changed?: ReadonlySet<number> | null, path = PAGE) =>
  findOversizedButtons(path, source, changed).map((f) => f.line);

describe('isCheckedPath', () => {
  test('isCheckedPath_WithPageOrSharedComponent_ShouldReturnTrue', () => {
    expect(isCheckedPath(PAGE)).toBe(true);
    expect(isCheckedPath('src/lib/components/layout/Tabs.svelte')).toBe(true);
  });
  test('isCheckedPath_WithPrimitiveFormSlideoutOrCompanion_ShouldReturnFalse', () => {
    expect(isCheckedPath('src/lib/components/elements/Button.svelte')).toBe(false);
    expect(isCheckedPath('src/lib/pages/user/UpsertUserForm.svelte')).toBe(false);
    expect(isCheckedPath('src/lib/pages/shipment-edit/ShipmentFormDocuments.svelte')).toBe(false);
    expect(isCheckedPath('src/lib/pages/shipment-detail/DocumentAttachSlideout.svelte')).toBe(false);
    expect(isCheckedPath('src/lib/components/shipment/FormSectionRail.svelte')).toBe(false);
    expect(isCheckedPath('src/lib/pages/test-shipments/testShipmentsOrchestrator.svelte.ts')).toBe(false);
  });
  test('isCheckedPath_WithFormNotFollowedByCapital_ShouldStillCheckTheFile', () => {
    expect(isCheckedPath('src/lib/components/elements/FormattedDate.svelte')).toBe(false);
    expect(isCheckedPath('src/lib/components/shared/FormattedDate.svelte')).toBe(true);
    expect(isCheckedPath('src/lib/components/shipments/ShipmentFormatter.svelte')).toBe(true);
  });
});

describe('findOversizedButtons', () => {
  test('findOversizedButtons_WithNoSizeMediumOrLarge_ShouldReportTheButton', () => {
    expect(lines('<Button ungated>Go</Button>')).toEqual([1]);
    expect(lines('<Button ungated size="medium">Go</Button>')).toEqual([1]);
    expect(lines('<Button ungated size="large">Go</Button>')).toEqual([1]);
    expect(lines("<Button ungated size={'large'}>Go</Button>")).toEqual([1]);
  });

  test('findOversizedButtons_WithSmallOrXtraSmall_ShouldReportNothing', () => {
    expect(lines('<Button ungated size="small">Go</Button>\n<Button ungated size="xtra-small">Go</Button>')).toEqual([]);
  });

  test('findOversizedButtons_WithDynamicSizeOrSpread_ShouldTrustItAndReportNothing', () => {
    expect(lines('<Button ungated size={compact ? "small" : "medium"}>Go</Button>')).toEqual([]);
    expect(lines('<Button ungated {size}>Go</Button>')).toEqual([]);
    expect(lines('<Button ungated {...rest}>Go</Button>')).toEqual([]);
  });

  test('findOversizedButtons_WithLinkType_ShouldReportNothing', () => {
    expect(lines('<Button ungated type="link" onclick={go}>Open</Button>')).toEqual([]);
  });

  test('findOversizedButtons_WithSizeOnlyInsideAnotherExpression_ShouldReportTheButton', () => {
    expect(lines('<Button ungated onclick={() => (o.size = "small")}>Go</Button>')).toEqual([1]);
  });

  test('findOversizedButtons_WithMultiLineTag_ShouldReadSizeAcrossLinesAndReportFirstLine', () => {
    expect(lines('<div>\n<Button\n  ungated\n  onclick={go}\n>Go</Button></div>')).toEqual([2]);
    expect(lines('<Button\n  ungated\n  size="small"\n>Go</Button>')).toEqual([]);
  });

  test('findOversizedButtons_WithButtonInFooterSnippet_ShouldReportNothing', () => {
    const src = '<CommandPanel>\n{#snippet footerActions()}\n<Button ungated type="primary">Save</Button>\n{/snippet}\n</CommandPanel>';
    expect(lines(src)).toEqual([]);
    expect(lines('{#snippet footer()}\n<Button ungated>Go</Button>\n{/snippet}')).toEqual([]);
  });

  test('findOversizedButtons_WithButtonAfterFooterOrInOtherSnippet_ShouldReportTheButton', () => {
    const src = '{#snippet footerActions()}\n<Button ungated>A</Button>\n{/snippet}\n{#snippet head()}\n<Button ungated>B</Button>\n{/snippet}';
    expect(lines(src)).toEqual([5]);
  });

  test('findOversizedButtons_WithNestedSnippetInsideFooter_ShouldStayInTheFooter', () => {
    const src = '{#snippet footerActions()}\n{#snippet inner()}{/snippet}\n<Button ungated>A</Button>\n{/snippet}';
    expect(lines(src)).toEqual([]);
  });

  test('findOversizedButtons_WithFormSurfaceOrPrimitiveFile_ShouldReportNothing', () => {
    expect(lines('<Button ungated>Go</Button>', null, 'src/lib/pages/user/UpsertUserForm.svelte')).toEqual([]);
    expect(lines('<Button ungated>Go</Button>', null, 'src/lib/components/elements/HelpButton.svelte')).toEqual([]);
  });

  test('findOversizedButtons_WithFullMarker_ShouldAllowWithReasonAndReportBareMarker', () => {
    expect(lines('<!-- button-size: full - the one action of this dedicated form -->\n<Button ungated>Go</Button>')).toEqual([]);
    const bare = findOversizedButtons(PAGE, '<!-- button-size: full -->\n<Button ungated>Go</Button>');
    expect(bare.map((f) => [f.line, f.bareMarker])).toEqual([[2, true]]);
  });

  test('findOversizedButtons_WithOwnClassMarker_ShouldAllowWithReasonAndReportBareMarker', () => {
    expect(lines('<!-- button-size: own-class - sized by .tab -->\n<Button ungated>Go</Button>')).toEqual([]);
    const bare = findOversizedButtons(PAGE, '<!-- button-size: own-class -->\n<Button ungated>Go</Button>');
    expect(bare.map((f) => [f.line, f.bareMarker])).toEqual([[2, true]]);
  });

  test('findOversizedButtons_WithButtonInCommentOrString_ShouldReportNothing', () => {
    expect(lines('<!-- <Button ungated>Go</Button> -->\n<p>{"<Button ungated>"}</p>')).toEqual([]);
  });

  test('findOversizedButtons_WithLinkWithBtnClass_ShouldReportUnlessSizedSmall', () => {
    expect(lines('<Link path="/x" class="btn-primary">New</Link>')).toEqual([1]);
    expect(lines('<Link path="/x" class="btn-primary small">New</Link>')).toEqual([]);
    expect(lines('<Link path="/x" class="btn-primary xtra-small">New</Link>')).toEqual([]);
    expect(lines('<Link path="/x">Plain link</Link>')).toEqual([]);
  });

  test('findOversizedButtons_WithChangedLines_ShouldReportOnlySitesWhoseTagLineChanged', () => {
    const src = '<Button ungated>A</Button>\n<Button ungated>B</Button>';
    expect(lines(src, new Set([2]))).toEqual([2]);
    expect(lines(src, new Set())).toEqual([]);
    expect(lines('<Button\n  ungated\n>A</Button>', new Set([2]))).toEqual([1]);
  });
});

test('countOversizedButtons_WithOversizedAndSmallButtons_ShouldCountOnlyOversized', () => {
  expect(countOversizedButtons(PAGE, '<Button ungated>A</Button>\n<Button ungated size="small">B</Button>')).toBe(1);
});
