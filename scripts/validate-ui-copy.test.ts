/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import {
  bannedLabel,
  findFormWordFindings,
  findScriptLabelFindings,
  findUiCopyFindings,
  isCheckedPath,
  stripExpressions,
  titleCaseProblem,
} from './uiCopyRules';

const PAGE = 'src/lib/pages/test-shipments/TestShipmentsPage.svelte';
const rules = (source: string) => findUiCopyFindings(PAGE, source).map((f) => `${f.line}:${f.rule}`);
const slideout = (title: string, confirm: string) =>
  `<RequestActionConfirmSlideout\n  title="${title}"\n  confirmLabel="${confirm}"\n/>`;

describe('isCheckedPath', () => {
  test('isCheckedPath_WithSvelteFileUnderSrc_ShouldReturnTrue', () => {
    expect(isCheckedPath('src/lib/pages/test-shipments/TestShipmentsPage.svelte')).toBe(true);
  });
  test('isCheckedPath_WithCompanionOrSvelteFileOutsideSrc_ShouldReturnFalse', () => {
    expect(isCheckedPath('src/lib/pages/test-shipments/testShipmentsOrchestrator.svelte.ts')).toBe(false);
    expect(isCheckedPath('scripts/Thing.svelte')).toBe(false);
    expect(findUiCopyFindings('src/lib/x.ts', '<Button ungated>Submit</Button>')).toEqual([]);
  });
});

describe('titleCaseProblem', () => {
  test('titleCaseProblem_WithTitleCaseAndLowercaseSmallWords_ShouldReturnNull', () => {
    expect(titleCaseProblem('Submit for Approval')).toBeNull();
    expect(titleCaseProblem('Withdraw from Approval')).toBeNull();
    expect(titleCaseProblem('Request Changes to Shipment')).toBeNull();
    expect(titleCaseProblem('Yes, Remove')).toBeNull();
    expect(titleCaseProblem('Submitting for Approval…')).toBeNull();
    expect(titleCaseProblem('+ Add Address')).toBeNull();
  });

  test('titleCaseProblem_WithSmallWord_ShouldWantLowercaseUnlessFirstOrPhrasalParticle', () => {
    expect(titleCaseProblem('Submit For Approval')).toEqual({ word: 'For', wants: 'lowercase' });
    expect(titleCaseProblem('To Do')).toBeNull();
    expect(titleCaseProblem('Sign In')).toBeNull();
    expect(titleCaseProblem('Sign in')).toEqual({ word: 'in', wants: 'capital' });
    expect(titleCaseProblem('Sign In Again')).toBeNull();
    expect(titleCaseProblem('Skip Sign In')).toBeNull();
    expect(titleCaseProblem('Turn On Notes')).toBeNull();
    expect(titleCaseProblem('Turn on Notes')).not.toBeNull();
    expect(titleCaseProblem('Log In or Sign Up')).toBeNull();
  });

  test('titleCaseProblem_WithLowercaseOrdinaryWord_ShouldWantCapital', () => {
    expect(titleCaseProblem('Request changes')).toEqual({ word: 'changes', wants: 'capital' });
    expect(titleCaseProblem('remove')).toEqual({ word: 'remove', wants: 'capital' });
  });

  test('titleCaseProblem_WithHyphenatedWord_ShouldJudgeEachPart', () => {
    expect(titleCaseProblem('Resend Set-Password Email')).toBeNull();
    expect(titleCaseProblem('Set Up Non-Corporate Sign-in')).toBeNull();
    expect(titleCaseProblem('Resend set-password email')).not.toBeNull();
    expect(titleCaseProblem('Non-corporate Sign-in')).toEqual({ word: 'corporate', wants: 'capital' });
  });

  test('titleCaseProblem_WithNonLetterWords_ShouldNotJudgeThem', () => {
    expect(titleCaseProblem('Download 3,894 Rows')).toBeNull();
    expect(titleCaseProblem('&times;')).toBeNull();
    expect(titleCaseProblem('← All Shipments')).toBeNull();
  });
});

describe('bannedLabel', () => {
  test('bannedLabel_WithBareVerb_ShouldReturnItWithOrWithoutEllipsis', () => {
    expect(bannedLabel('Submit')).toBe('Submit');
    expect(bannedLabel(' withdraw… ')).toBe('withdraw');
    expect(bannedLabel('Approve')).toBe('Approve');
    expect(bannedLabel('Resubmit')).toBe('Resubmit');
    for (const w of ['Save', 'Saving…', 'Creating…', 'Updating…', 'Adding…', 'saving', 'Adding']) expect(bannedLabel(w)).toBe(w.replace('…', ''));
  });
  test('bannedLabel_WithVerbAndObject_ShouldReturnNull', () => {
    expect(bannedLabel('Submit for Approval')).toBeNull();
    expect(bannedLabel('Approve Shipment')).toBeNull();
    expect(bannedLabel('Withdraw from Approval')).toBeNull();
    expect(bannedLabel('Save Shipment')).toBeNull();
    expect(bannedLabel('Saving Shipment…')).toBeNull();
    expect(bannedLabel('Adding Shipment…')).toBeNull();
    expect(bannedLabel('')).toBeNull();
  });
});

describe('stripExpressions', () => {
  test('stripExpressions_WithBalancedBraces_ShouldRemoveThemAndKeepSurroundingText', () => {
    expect(stripExpressions('Remove {a ? {b: 1} : 2} now')).toBe('Remove  now');
  });
});

describe('findUiCopyFindings', () => {
  test('findUiCopyFindings_WithDetailHeaderWithoutKind_ShouldReportDetailKind', () => {
    expect(rules('<DetailHeader title="x" />')).toEqual(['1:detail-kind']);
    expect(rules('<DetailHeader\n  title="x"\n  kindDetail="y"\n/>')).toEqual(['1:detail-kind']);
  });

  test('findUiCopyFindings_WithDetailHeaderKindInAnyForm_ShouldReportNothing', () => {
    expect(rules('<DetailHeader kind="Shipment" title="x" />')).toEqual([]);
    expect(rules('<DetailHeader kind={k} title="x" />')).toEqual([]);
    expect(rules('<DetailHeader {kind} title="x" />')).toEqual([]);
    expect(rules('<DetailHeader {...props} />')).toEqual([]);
  });

  test('findUiCopyFindings_WithPropEndingInKind_ShouldStillReportDetailKind', () => {
    expect(rules('<DetailHeader title="x" lead={kindBadge} />')).toEqual(['1:detail-kind']);
  });

  test('findUiCopyFindings_WithTitleAndConfirmLabelDiffering_ShouldReportConfirmPair', () => {
    expect(rules(slideout('Remove Shipment', 'Remove'))).toEqual(['1:confirm-pair']);
  });

  test('findUiCopyFindings_WithTitleAndConfirmLabelEqual_ShouldReportNothing', () => {
    expect(rules(slideout('Remove Shipment', 'Remove Shipment'))).toEqual([]);
  });

  test('findUiCopyFindings_WithExpressionTitleOrConfirmLabel_ShouldNotCompareThem', () => {
    expect(rules('<RequestActionConfirmSlideout title={t} confirmLabel="Remove Document" />')).toEqual([]);
    expect(rules('<DenyReasonSlideout title="Request Changes" confirmLabel={c} />')).toEqual([]);
  });

  test('findUiCopyFindings_WithLiteralTitleOnLabelledButton_ShouldReportButtonTitle', () => {
    expect(rules('<Button ungated title="Save it">Save Shipment</Button>')).toEqual(['1:button-title']);
  });

  test('findUiCopyFindings_WithExpressionTitleOnButton_ShouldReportNothing', () => {
    expect(rules('<Button ungated title={reason}>Save Shipment</Button>')).toEqual([]);
    expect(rules('<Button ungated title={ok ? undefined : "Why not"}>Save Shipment</Button>')).toEqual([]);
  });

  test('findUiCopyFindings_WithIconOnlyButtonTitle_ShouldReportNothing', () => {
    expect(rules('<Button ungated iconOnly title="Remove">{#snippet icon()}<Icon name="trash" />{/snippet}</Button>')).toEqual([]);
    expect(rules('<Button ungated title="Pin"><Icon name="pin" /></Button>')).toEqual([]);
  });

  test('findUiCopyFindings_WithGlyphOnlyButtonTitle_ShouldReportNothing', () => {
    expect(rules('<Button ungated title="Dismiss">&#x2715;</Button>')).toEqual([]);
    expect(rules('<Button ungated title="Choose columns">⚙ {#if n}<span>{n}</span>{/if}</Button>')).toEqual([]);
  });

  test('findUiCopyFindings_WithExpressionLabelAndLiteralTitle_ShouldReportButtonTitle', () => {
    expect(rules('<Button ungated title="Why">{label}</Button>')).toEqual(['1:button-title']);
  });

  test('findUiCopyFindings_WithBareSaveOrProgressLabelInButton_ShouldReportBannedLabel', () => {
    expect(rules('<Button ungated>Save</Button>')).toEqual(['1:banned-label']);
    expect(rules("<Button ungated>{busy ? 'Saving…' : 'Save'}</Button>")).toEqual(['1:banned-label', '1:banned-label']);
    expect(rules("<Button ungated>{busy ? 'Creating…' : 'Create Shipment'}</Button>")).toEqual(['1:banned-label']);
    expect(rules("<Button ungated>{busy ? 'Updating…' : 'Save Shipment'}</Button>")).toEqual(['1:banned-label']);
    expect(rules("<Button ungated>{busy ? 'Adding…' : 'Add Shipment'}</Button>")).toEqual(['1:banned-label']);
  });

  test('findUiCopyFindings_WithBareConfirmAndProcessingLabels_ShouldReportBannedLabel', () => {
    expect(rules('<RequestActionConfirmSlideout title="Save" confirmLabel="Save" confirmProcessingLabel="Saving…" />')).toEqual([
      '1:banned-label',
      '1:banned-label',
    ]);
  });

  test('findUiCopyFindings_WithLabelsNamingTheThing_ShouldReportNothing', () => {
    expect(rules("<Button ungated>{busy ? 'Saving Shipment…' : 'Save Shipment'}</Button>")).toEqual([]);
    expect(rules("<Button ungated>{busy ? 'Adding Shipment…' : 'Add Shipment'}</Button>")).toEqual([]);
    expect(rules('<RequestActionConfirmSlideout title="Remove Shipment" confirmLabel="Remove Shipment" confirmProcessingLabel="Removing Shipment…" />')).toEqual([]);
  });

  test('findUiCopyFindings_WithBareProcessingLabelOnDenyReasonSlideout_ShouldReportBannedLabel', () => {
    expect(rules('<DenyReasonSlideout title="Request Changes" confirmLabel="Request Changes" confirmProcessingLabel="Updating…" />')).toEqual(['1:banned-label']);
    expect(rules('<DenyReasonSlideout title="Request Changes" confirmLabel="Request Changes" confirmProcessingLabel="Requesting Changes…" />')).toEqual([]);
  });

  test('findUiCopyFindings_WithAutosaveStatusOutsideButton_ShouldReportNothing', () => {
    expect(rules("<p class=\"muted\">{saving ? 'Saving…' : 'Saved to device'}</p>")).toEqual([]);
    expect(rules('<StatusText message="Saving…" variant="muted" />')).toEqual([]);
  });

  test('findUiCopyFindings_WithBareVerbAsButtonText_ShouldReportBannedLabel', () => {
    expect(rules('<Button ungated>Submit</Button>')).toEqual(['1:banned-label']);
    expect(rules('<Button ungated>Withdraw</Button>')).toEqual(['1:banned-label']);
  });

  test('findUiCopyFindings_WithBareVerbInTernary_ShouldReportItButNotVerbWithObject', () => {
    expect(rules("<Button ungated>{x ? 'Resubmit' : 'Submit for Approval'}</Button>")).toEqual(['1:banned-label']);
    expect(rules("<Button ungated>{x ? 'Resubmit for Approval' : 'Submit for Approval'}</Button>")).toEqual([]);
  });

  test('findUiCopyFindings_WithBareVerbConfirmLabel_ShouldReportBannedLabel', () => {
    expect(rules('<RequestActionConfirmSlideout title="Approve" confirmLabel="Approve" />')).toEqual(['1:banned-label']);
  });

  test('findUiCopyFindings_WithLiteralButtonTextNotTitleCase_ShouldReportTitleCase', () => {
    expect(rules('<Button ungated>Request changes</Button>')).toEqual(['1:title-case']);
    expect(rules('<Button ungated>Request Changes</Button>')).toEqual([]);
  });

  test('findUiCopyFindings_WithButtonTextInExpression_ShouldNotReadIt', () => {
    expect(rules(`<Button ungated>{processing ? "working…" : "Open"}</Button>`)).toEqual([]);
  });

  test('findUiCopyFindings_WithMarkupInsideButton_ShouldReadOnlyTheText', () => {
    expect(rules('<Button ungated><span class="x">Jump to next</span></Button>')).toEqual(['1:title-case']);
    expect(rules('<Button ungated><Icon name="pin" size={12} /></Button>')).toEqual([]);
  });

  test('findUiCopyFindings_WithSlideoutTitlesAndConfirmLabels_ShouldCheckLiteralsOnly', () => {
    expect(rules('<CommandPanel title="Attach document" onclose={c} />')).toEqual(['1:title-case']);
    expect(rules('<CommandPanel title={`${c.code} ${c.name}`} onclose={c} />')).toEqual([]);
    expect(rules('<CommandPanel title="Saved {name}" onclose={c} />')).toEqual([]);
    expect(rules('<RequestActionConfirmSlideout title="Remove Document" confirmLabel="Remove document" />')).toEqual([
      '1:title-case',
      '1:confirm-pair',
    ]);
  });

  test('findUiCopyFindings_WithSubtitle_ShouldNotCheckIt', () => {
    expect(rules('<CommandPanel title="Edit Shipment" subtitle="the shipment we track" onclose={c} />')).toEqual([]);
  });

  test('findUiCopyFindings_WithReasonedMarkerAbove_ShouldReportNothing', () => {
    expect(rules('<!-- ui-copy: reviewed - key hint is the label -->\n<Button ungated title="Palette">Go K</Button>')).toEqual([]);
  });

  test('findUiCopyFindings_WithBareMarker_ShouldReportMarkerAndTheExcusedRule', () => {
    expect(rules('<!-- ui-copy: reviewed -->\n<Button ungated>Submit</Button>')).toEqual(['2:marker', '2:banned-label']);
  });

  test('findUiCopyFindings_WithMarkerTwoLinesUp_ShouldNotExcuse', () => {
    expect(rules('<!-- ui-copy: reviewed - why -->\n\n<Button ungated>Submit</Button>')).toEqual(['3:banned-label']);
  });

  test('findUiCopyFindings_WithButtonInScriptOrComment_ShouldReportNothing', () => {
    expect(rules('<script>const x = "<Button ungated>Submit</Button>";</script>\n<!-- <Button ungated>Submit</Button> -->')).toEqual([]);
  });
});

describe('findScriptLabelFindings', () => {
  const ORCH = 'src/lib/pages/x/xOrchestrator.svelte.ts';
  const scripts = (source: string, path = ORCH) => findScriptLabelFindings(path, source).map((f) => `${f.line}:${f.rule}`);

  test('findScriptLabelFindings_WithBareLiteralFromLabelGetter_ShouldReportBannedLabel', () => {
    expect(scripts("get processingLabel() {\n  if (this.busy) return this.isNew ? 'Creating…' : 'Updating…';\n  return null;\n}")).toEqual([
      '1:banned-label',
      '1:banned-label',
    ]);
  });
  test('findScriptLabelFindings_WithBareLiteralInDerivedOrAssignment_ShouldReportBannedLabel', () => {
    expect(scripts("saveLabel = $derived(this.busy ? 'Saving…' : 'Save Shipment');")).toEqual(['1:banned-label']);
    expect(scripts("run() {\n  this.submitProcessingLabel = 'Adding…';\n}")).toEqual(['2:banned-label']);
  });
  test('findScriptLabelFindings_WithNamedLabelsOrNonLabelMembers_ShouldReportNothing', () => {
    expect(scripts("get processingLabel() {\n  return this.isNew ? 'Creating Shipment…' : 'Saving Shipment…';\n}")).toEqual([]);
    expect(scripts("autosaveStatus = 'Saving…';\ncaption = $derived(this.busy ? 'Updating…' : '');")).toEqual([]);
    expect(scripts("get kindLabel() {\n  return this.kind === 'Save' ? 'Shipment' : 'Job';\n}")).toEqual([]);
  });
  test('findScriptLabelFindings_WithReasonedMarkerAbove_ShouldReportNothing', () => {
    expect(scripts("// ui-copy: reviewed - excluded on purpose\nupdateLabel = $derived('Updating…');")).toEqual([]);
  });
  test('findScriptLabelFindings_WithSlashesInsideString_ShouldNotTreatThemAsComment', () => {
    expect(scripts("helpLabel = $derived('see https://x.test');\nprocessingLabel = 'Saving…';")).toEqual(['2:banned-label']);
    expect(scripts("helpLabel = $derived('see https://x.test'); // Saving…")).toEqual([]);
  });
  test('findScriptLabelFindings_WithTemplateLiteral_ShouldReadItOnlyWithoutInterpolation', () => {
    expect(scripts("processingLabel = $derived(this.busy ? `Saving…` : 'Save Shipment');")).toEqual(['1:banned-label']);
    expect(scripts("processingLabel = $derived(this.busy ? `Saving ${this.name}…` : 'Save Shipment');")).toEqual([]);
  });
  test('findScriptLabelFindings_WithLongOrUnclosedMember_ShouldReadToTheEnd', () => {
    const body = Array.from({ length: 60 }, (_, i) => `  const a${i} = ${i};`).join('\n');
    expect(scripts(`get processingLabel() {\n${body}\n  return 'Saving…';\n}`)).toEqual(['1:banned-label']);
    const open = 'get processingLabel() {\n' + Array.from({ length: 210 }, () => '  x();').join('\n');
    expect(scripts(open)).toEqual(['1:banned-label']);
  });
  test('findScriptLabelFindings_WithCaseLiteralOrTypeUnion_ShouldSkipIt', () => {
    expect(scripts("get stateLabel() {\n  switch (this.s) {\n    case 'Saving':\n      return 'Working';\n  }\n}")).toEqual([]);
    expect(scripts("stateLabel: 'Saving' | 'Adding' | null = null;")).toEqual([]);
    expect(scripts("stateLabel = this.x || 'Saving…';")).toEqual(['1:banned-label']);
  });
  test('findScriptLabelFindings_WithFileNotSvelteTsUnderSrc_ShouldReportNothing', () => {
    expect(scripts("processingLabel = 'Saving…';", 'src/lib/util/x.ts')).toEqual([]);
    expect(scripts("processingLabel = 'Saving…';", 'scripts/x.svelte.ts')).toEqual([]);
  });
});

describe('findFormWordFindings', () => {
  const words = (source: string) => findFormWordFindings(PAGE, source).map((f) => `${f.line}:${f.rule}`);

  test('findFormWordFindings_WithPlaceholderOnAPlainTextInput_ShouldReportPlaceholder', () => {
    expect(words('<TextInput\n  value={v}\n  placeholder="MSKU 123456 7"\n/>')).toEqual(['1:placeholder']);
  });

  test('findFormWordFindings_WithPlaceholderOnATextareaNumberOrEmailInput_ShouldReportPlaceholder', () => {
    expect(words('<Textarea value={v} placeholder="Notes" />')).toEqual(['1:placeholder']);
    expect(words('<NumberInput value={n} placeholder="0" />')).toEqual(['1:placeholder']);
    expect(words('<EmailInput value={v} placeholder="name@example.com" />')).toEqual(['1:placeholder']);
    expect(words('<Textarea value={v} />')).toEqual([]);
  });

  test('findFormWordFindings_WithASearchBoxNamingWhatItMatches_ShouldReturnNothing', () => {
    expect(words('<TextInput type="search" value={v} placeholder="Page name" />')).toEqual([]);
    expect(words('<Combobox placeholder="Code or any word of the name" />')).toEqual([]);
  });

  test('findFormWordFindings_WithAnInstructionInAnyPlaceholder_ShouldReportPlaceholder', () => {
    expect(words('<Combobox placeholder="Choose a customer" />')).toEqual(['1:placeholder']);
    expect(words("<Combobox placeholder={x ? 'Select the office first' : p} />")).toEqual(['1:placeholder']);
    expect(words('<DataTable placeholder="Search…" />')).toEqual(['1:placeholder']);
  });

  test('findFormWordFindings_WithAnEmptyChoiceOtherThanNotSetOrAll_ShouldReportEmptyOption', () => {
    expect(words('<option value="">Choose…</option>\n<option value="">Not set</option>\n<option value="">All offices</option>')).toEqual(['1:empty-option']);
  });

  test('findFormWordFindings_WithAReviewedMarkerAbove_ShouldReturnNothing', () => {
    expect(words('<!-- ui-copy: reviewed - the box is a code scanner target -->\n<TextInput value={v} placeholder="Scan" />')).toEqual([]);
  });
});
