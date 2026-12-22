/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { countMutationButtons, extractMutationButtons, findMutationButtons, isCheckedPath } from './mutationButtonRules';

const PAGE = 'src/lib/pages/test-shipments/TestShipmentsPage.svelte';
const lines = (source: string, changed?: ReadonlySet<number> | null) =>
  findMutationButtons(PAGE, source, changed).map((f) => f.line);

describe('isCheckedPath', () => {
  test('isCheckedPath_WithSvelteFileUnderSrc_ShouldReturnTrue', () => {
    expect(isCheckedPath('src/lib/pages/test-shipments/TestShipmentsPage.svelte')).toBe(true);
    expect(isCheckedPath('src/lib/components/elements/ActionHint.svelte')).toBe(true);
  });

  test('isCheckedPath_WithCompanionOrSvelteFileOutsideSrc_ShouldReturnFalse', () => {
    expect(isCheckedPath('src/lib/pages/test-shipments/testShipmentsOrchestrator.svelte.ts')).toBe(false);
    expect(isCheckedPath('scripts/Thing.svelte')).toBe(false);
  });
});

describe('findMutationButtons', () => {
  test('findMutationButtons_WithReadOnlyGatedButtonWithoutDisabled_ShouldReportIt', () => {
    expect(lines('<Button type="primary" disabledWhenReadOnly onclick={o.save}>Save</Button>')).toEqual([1]);
  });

  test('findMutationButtons_WithAnyDisabledExpression_ShouldReportNothing', () => {
    expect(lines('<Button disabledWhenReadOnly disabled={!o.canSave} onclick={o.save}>Save</Button>')).toEqual([]);
    expect(lines('<Button disabledWhenReadOnly disabled={o.isProcessing} onclick={o.save}>Save</Button>')).toEqual([]);
    expect(lines('<Button disabledWhenReadOnly {disabled} onclick={o.save}>Save</Button>')).toEqual([]);
  });

  test('findMutationButtons_WithoutDisabledWhenReadOnlyOrOperationName_ShouldReportNothing', () => {
    expect(lines('<Button onclick={o.cancel}>Cancel</Button>\n<Button disabled={x}>Go</Button>')).toEqual([]);
  });

  test('findMutationButtons_WithOperationName_ShouldRequireDisabled', () => {
    expect(lines('<Button operationName="closeShipment" disabledWhenReadOnly onclick={o.sweep}>Sweep</Button>')).toEqual([1]);
    expect(lines('<Button operationName="closeShipment" disabledWhenReadOnly disabled={!o.canSweep} onclick={o.sweep}>Sweep</Button>')).toEqual([]);
    expect(lines('<Button disabledWhenReadOnly operationName="upsertUserAccount" disabled={!o.canSave}>Save</Button>')).toEqual([]);
  });

  test('findMutationButtons_WithOperationNameWithoutDisabledWhenReadOnly_ShouldReportMissingReadOnly', () => {
    const src = '<Button operationName="closeShipment" disabled={!o.canSweep} onclick={o.sweep}>Sweep</Button>';
    expect(findMutationButtons(PAGE, src)).toEqual([{ line: 1, endLine: 1, bareMarker: false, ungatedMutation: false, missingReadOnly: true }]);
    expect(lines('<Button operationName="closeShipment" disabledWhenReadOnly={false} disabled={x}>Sweep</Button>')).toEqual([1]);
  });

  test('findMutationButtons_WithOperationNameAndReviewedMarker_ShouldAllowItWhileReadOnly', () => {
    const src = ['<!-- mutation-button: reviewed - turns read-only mode off, so it must work while read-only -->', '<Button operationName="updateSystemSetting" disabled={!o.canSave}>Save</Button>'].join('\n');
    expect(lines(src)).toEqual([]);
  });

  test('findMutationButtons_WithOperationNameOnlyInExpressionOrString_ShouldReportNothing', () => {
    expect(lines('<Button title="operationName" onclick={() => (o.operationName = 1)}>Go</Button>')).toEqual([]);
  });

  test('findMutationButtons_WithDisabledWhenReadOnlyFalse_ShouldOptOutUnlessOperationNameIsSet', () => {
    expect(lines('<Button disabledWhenReadOnly={false} onclick={o.go}>Go</Button>')).toEqual([]);
    expect(lines('<Button disabledWhenReadOnly={ false } onclick={o.go}>Go</Button>')).toEqual([]);
    expect(lines('<Button disabledWhenReadOnly={flag} onclick={o.go}>Go</Button>')).toEqual([1]);
    expect(lines('<Button disabledWhenReadOnly={true} onclick={o.go}>Go</Button>')).toEqual([1]);
    expect(lines('<Button disabledWhenReadOnly={false} operationName="upsertUserAccount">Go</Button>')).toEqual([1]);
  });

  test('findMutationButtons_WithDisabledOnlyInExpressionOrString_ShouldNotTreatItAsDisabledProp', () => {
    expect(lines('<Button disabledWhenReadOnly onclick={() => (o.disabled = true)}>Go</Button>')).toEqual([1]);
    expect(lines('<Button disabledWhenReadOnly title="disabled={x}" onclick={o.go}>Go</Button>')).toEqual([1]);
    expect(lines("<Button disabledWhenReadOnly onclick={() => log('disabled')}>Go</Button>")).toEqual([1]);
  });

  test('findMutationButtons_WithDisabledWhenReadOnlyInEitherOrder_ShouldNotReadItAsDisabled', () => {
    expect(lines('<Button disabledWhenReadOnly>Go</Button>')).toEqual([1]);
    expect(lines('<Button disabled={!o.canGo} disabledWhenReadOnly>Go</Button>')).toEqual([]);
  });

  test('findMutationButtons_WithSpread_ShouldReportNothing', () => {
    expect(lines('<Button disabledWhenReadOnly {...rest}>Go</Button>')).toEqual([]);
  });

  test('findMutationButtons_WithMultiLineOpeningTag_ShouldReportOneElementAtItsFirstLine', () => {
    const source = [
      '<div>',
      '  <Button',
      '    type="primary"',
      '    disabledWhenReadOnly',
      '    onclick={() => go(1)}',
      '  >Go</Button>',
      '</div>',
    ].join('\n');
    const [f] = findMutationButtons(PAGE, source);
    expect(f).toMatchObject({ line: 2, endLine: 6 });
  });

  test('findMutationButtons_WithSeveralButtons_ShouldReportOnlyTheUngatedOne', () => {
    const source = [
      '<Button disabledWhenReadOnly disabled={!o.canSave} onclick={o.save}>Save</Button>',
      '<Button disabledWhenReadOnly onclick={o.remove}>Remove</Button>',
      '<Button onclick={o.cancel}>Cancel</Button>',
    ].join('\n');
    expect(lines(source)).toEqual([2]);
  });

  test('findMutationButtons_WithPatternInCommentOrScript_ShouldReportNothing', () => {
    const source = [
      '<script lang="ts">',
      "  const s = '<Button disabledWhenReadOnly>';",
      '</script>',
      '<!-- <Button disabledWhenReadOnly> -->',
      '<p>text</p>',
    ].join('\n');
    expect(lines(source)).toEqual([]);
  });

  test('findMutationButtons_WithReviewedMarker_ShouldClearWithReasonAndReportBareMarker', () => {
    const reviewed = ['<!-- mutation-button: reviewed - opens the form, nothing to gate -->', '<Button disabledWhenReadOnly onclick={o.edit}>Edit</Button>'].join('\n');
    expect(lines(reviewed)).toEqual([]);
    const bare = ['<!-- mutation-button: reviewed -->', '<Button disabledWhenReadOnly onclick={o.edit}>Edit</Button>'].join('\n');
    expect(findMutationButtons(PAGE, bare)).toEqual([{ line: 2, endLine: 2, bareMarker: true, ungatedMutation: false, missingReadOnly: false }]);
  });

  test('findMutationButtons_WithChangedLines_ShouldReportOnlyButtonsWhoseOpeningTagChanged', () => {
    const source = ['<Button disabledWhenReadOnly onclick={o.a}>A</Button>', '<p>x</p>', '<Button disabledWhenReadOnly onclick={o.b}>B</Button>'].join('\n');
    expect(lines(source, new Set([3]))).toEqual([3]);
    expect(lines(source, new Set([2]))).toEqual([]);
    expect(lines(source, new Set())).toEqual([]);
    expect(lines(source, null)).toEqual([1, 3]);
  });

  test('findMutationButtons_WhenOnlyTheLabelChanged_ShouldReportNothing', () => {
    const source = ['<Button', '  disabledWhenReadOnly', '  onclick={o.a}', '>', '  Label', '</Button>'].join('\n');
    expect(lines(source, new Set([5]))).toEqual([]);
    expect(lines(source, new Set([2]))).toEqual([1]);
  });

  test('findMutationButtons_WithUngatedAndDisabledWhenReadOnly_ShouldReportUngatedMutation', () => {
    const src = '<Button ungated disabledWhenReadOnly disabled={!o.canSave} onclick={o.save}>Save</Button>';
    expect(findMutationButtons(PAGE, src)).toEqual([{ line: 1, endLine: 1, bareMarker: false, ungatedMutation: true, missingReadOnly: false }]);
  });

  test('findMutationButtons_WithReviewedMarkerOnUngatedMutation_ShouldStillReportIt', () => {
    const src = '<!-- mutation-button: reviewed - opens a form -->\n<Button ungated disabledWhenReadOnly>Save</Button>';
    expect(findMutationButtons(PAGE, src).map((f) => f.ungatedMutation)).toEqual([true]);
  });

  test('findMutationButtons_WithPlainUngatedButton_ShouldReportNothing', () => {
    expect(lines('<Button ungated onclick={o.cancel}>Cancel</Button>')).toEqual([]);
    expect(lines('<Button ungated disabledWhenReadOnly={false} onclick={o.cancel}>Cancel</Button>')).toEqual([]);
  });
});

describe('countMutationButtons', () => {
  test('countMutationButtons_WithGatedUngatedAndReviewedButtons_ShouldCountEachKind', () => {
    const source = [
      '<Button disabledWhenReadOnly disabled={!o.canSave}>Save</Button>',
      '<Button disabledWhenReadOnly>Bare</Button>',
      '<!-- mutation-button: reviewed - only navigates -->',
      '<Button disabledWhenReadOnly>Reviewed</Button>',
      '<Button operationName="upsertUserAccount">ByRole</Button>',
      '<Button>Cancel</Button>',
    ].join('\n');
    expect(countMutationButtons(PAGE, source)).toEqual({ mutationButtons: 4, ungated: 2, ungatedMutations: 0, reviewed: 1 });
    expect(extractMutationButtons(source)).toHaveLength(4);
  });

  test('countMutationButtons_WithUncheckedFile_ShouldCountNothing', () => {
    expect(countMutationButtons('scripts/Thing.svelte', '<Button disabledWhenReadOnly>x</Button>')).toEqual({
      mutationButtons: 0,
      ungated: 0,
      ungatedMutations: 0,
      reviewed: 0,
    });
  });

  test('countMutationButtons_WithUngatedMutationButton_ShouldCountItAsUngatedMutation', () => {
    const src = '<Button ungated disabledWhenReadOnly>A</Button>\n<Button operationName="upsertShipment" disabled={x}>B</Button>';
    expect(countMutationButtons(PAGE, src)).toEqual({ mutationButtons: 2, ungated: 1, ungatedMutations: 1, reviewed: 0 });
  });
});
