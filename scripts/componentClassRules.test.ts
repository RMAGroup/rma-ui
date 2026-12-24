/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  checkRepo,
  classifyRepeats,
  classValueTokens,
  COMPONENT_CLASS_OWNERS,
  countComponentClasses,
  describeOwner,
  describeSlice,
  extractClassAttributes,
  extractComponentClassUses,
  findComponentClasses,
  findCrossFileRepeats,
  isCheckedPath,
  isRepeatScanPath,
  KNOWN_CROSS_FILE_REPEATS,
  ownerOf,
  repeatTokens,
  sliceLabel,
  type ClassOwner,
  type Slice,
} from './componentClassRules';

const PAGE = 'src/lib/pages/vendors/VendorsPage.svelte';

// WHY: stand-in owners keep the mechanics tests still when the real map changes.
const OWNERS: readonly ClassOwner[] = [
  {
    component: 'Frame',
    path: 'src/lib/components/layout/Frame.svelte',
    classes: ['fx-frame', 'fx-frame--single-row', 'fx-frame--title-yields', 'fx-frame__lead', 'fx-frame__controls', 'fx-frame__trailing'],
  },
  { component: 'Scroller', path: 'src/lib/components/layout/Scroller.svelte', classes: ['fx-scroll'] },
  { component: 'Pinned', path: 'src/lib/components/layout/Pinned.svelte', classes: ['fx-pinned'] },
  { component: 'Strip', path: 'src/lib/components/layout/Strip.svelte', classes: ['fx-strip'] },
  { component: 'Counter', path: 'src/lib/components/elements/Counter.svelte', classes: ['fx-count', 'fx-count__noun'] },
  { component: 'Gauge', path: 'src/lib/components/elements/Gauge.svelte', classes: [], families: ['fx-gauge'] },
];
const find = (path: string, source: string, owners: readonly ClassOwner[] = OWNERS) => findComponentClasses(path, source, owners);
const count = (path: string, source: string, owners: readonly ClassOwner[] = OWNERS) => countComponentClasses(path, source, owners);
const uses = (source: string, owners: readonly ClassOwner[] = OWNERS) => extractComponentClassUses(source, owners);
const found = (source: string, owners: readonly ClassOwner[] = OWNERS) =>
  find(PAGE, source, owners).map((f) => `${f.line}:${f.component}:${f.classes.join(',')}`);
const tokens = (source: string) => extractClassAttributes(source).map((a) => a.tokens);

describe('isCheckedPath', () => {
  test('isCheckedPath_WithSvelteFileUnderSrc_ShouldApplyOutsideTheComponentLayerOnly', () => {
    expect(isCheckedPath('src/lib/pages/vendors/VendorsPage.svelte')).toBe(true);
    expect(isCheckedPath('src/lib/ui-shell/AppShell.svelte')).toBe(true);
    expect(isCheckedPath('src/routes/+layout.svelte')).toBe(true);
    expect(isCheckedPath('src/lib/components/layout/Tabs.svelte')).toBe(false);
    expect(isCheckedPath('src/lib/components/elements/Panel.svelte')).toBe(false);
    expect(isCheckedPath('src/lib/components/vendors/AddressPanel.svelte')).toBe(false);
  });

  test('isCheckedPath_WithFileThatIsNotSvelteUnderSrc_ShouldIgnoreIt', () => {
    expect(isCheckedPath('src/lib/reactiveQueryHandlers/a.svelte.ts')).toBe(false);
    expect(isCheckedPath('scripts/Thing.svelte')).toBe(false);
    expect(isCheckedPath('src/global.css')).toBe(false);
  });
});

describe('ownerOf', () => {
  test('ownerOf_WithExactClass_ShouldFindTheOwningComponent', () => {
    expect(ownerOf('fx-frame__lead', OWNERS)?.component).toBe('Frame');
    expect(ownerOf('fx-scroll', OWNERS)?.component).toBe('Scroller');
    expect(ownerOf('fx-count__noun', OWNERS)?.component).toBe('Counter');
  });

  test('ownerOf_WithFamilyBlockModifierOrElement_ShouldFindTheFamilyOwner', () => {
    expect(ownerOf('fx-gauge', OWNERS)?.component).toBe('Gauge');
    expect(ownerOf('fx-gauge--accent', OWNERS)?.component).toBe('Gauge');
    expect(ownerOf('fx-gauge__label', OWNERS)?.component).toBe('Gauge');
    expect(ownerOf('fx-gauge-extra', OWNERS)).toBeUndefined();
  });

  test('ownerOf_WithClassTheComponentDoesNotEmit_ShouldFindNoOwnerEvenWithASharedPrefix', () => {
    expect(ownerOf('fx-frame__sep', OWNERS)).toBeUndefined();
    expect(ownerOf('tab', OWNERS)).toBeUndefined();
  });
});

// WHY: what the real map leaves out is as much a decision as what it lists, so both are pinned.
test('ownerOf_WithTheRealMap_ShouldListTheShippingComponentsAndTheClassesTheyAloneWrite', () => {
  expect(COMPONENT_CLASS_OWNERS.map((o) => o.component)).toEqual([
    'FormLayout',
    'FormSectionList',
    'ToolbarActions',
    'MenuHeading',
    'InlineConfirm',
    'Chip',
    'ViewToolbar',
    'Count',
    'Metric',
    'Badge',
    'Tabs',
    'StatusText',
    'TextInput',
    'Selector',
    'ActionReasons',
    'ActionHint',
    'StatusMark',
    'NoticePill',
    'Panel',
    'CopyButton',
    'Copyable',
    'Notice',
    'MoneyBand',
    'Stepper',
    'StepMap',
    'DetailHeader',
    'DetailLayout',
    'FilterBar',
    'PinnedRegion',
    'SegmentedControl',
    'Checkbox',
    'Held',
  ]);
  expect(ownerOf('vr-layout--status')?.component).toBe('FormLayout');
  expect(ownerOf('vr-rail__item--active')?.component).toBe('FormSectionList');
  expect(ownerOf('toolbar-actions__more')?.component).toBe('ToolbarActions');
  expect(ownerOf('menu-heading')?.component).toBe('MenuHeading');
  expect(ownerOf('inline-confirm')?.component).toBe('InlineConfirm');
  expect(ownerOf('inline-confirm--stacked')?.component).toBe('InlineConfirm');
  expect(ownerOf('inline-confirm__prompt')?.component).toBe('InlineConfirm');
  expect(ownerOf('chip__label')?.component).toBe('Chip');
  expect(ownerOf('chip-list')).toBeUndefined();
  expect(ownerOf('view-toolbar--count-yields')).toBeUndefined();
  expect(ownerOf('view-toolbar--single-row')?.component).toBe('ViewToolbar');
  expect(ownerOf('view-toolbar--title-yields')).toBeUndefined();
  expect(ownerOf('md-count__noun')?.component).toBe('Count');
  expect(ownerOf('metric__label')?.component).toBe('Metric');
  expect(ownerOf('panel-chip-danger')?.component).toBe('Badge');
  expect(ownerOf('tabs-container--collapsed')?.component).toBe('Tabs');
  expect(ownerOf('status-text')?.component).toBe('StatusText');
  expect(ownerOf('selector-option--selected')?.component).toBe('Selector');
  expect(ownerOf('action-hint__text')?.component).toBe('ActionHint');
  expect(ownerOf('status-mark--done')?.component).toBe('StatusMark');
  expect(ownerOf('status-mark__shape')?.component).toBe('StatusMark');
  expect(ownerOf('notice-pill--danger')?.component).toBe('NoticePill');
  expect(ownerOf('filter-bar__reset')?.component).toBe('FilterBar');
  expect(ownerOf('toolbar-filter-select')).toBeUndefined();
  expect(ownerOf('view-pinned')?.component).toBe('PinnedRegion');
  expect(ownerOf('segmented-control--stages')?.component).toBe('SegmentedControl');
  expect(ownerOf('checkbox-wrapper--resting')?.component).toBe('Checkbox');
  expect(ownerOf('panel-head')?.component).toBe('Panel');
  expect(ownerOf('panel-subtitle')?.component).toBe('Panel');
  expect(ownerOf('copy-button')?.component).toBe('CopyButton');
  expect(ownerOf('copy-button--copied')?.component).toBe('CopyButton');
  expect(ownerOf('copy-button--inline')?.component).toBe('CopyButton');
  expect(ownerOf('copy-host')?.component).toBe('Copyable');
  expect(ownerOf('inline-confirm')?.component).toBe('InlineConfirm');
  expect(ownerOf('inline-confirm__prompt')?.component).toBe('InlineConfirm');
  expect(ownerOf('panel-notice--stack')?.component).toBe('Notice');
  expect(ownerOf('money-band__title')?.component).toBe('MoneyBand');
  expect(ownerOf('stepper-item__line--done')?.component).toBe('Stepper');
  expect(ownerOf('detail-header__title')?.component).toBe('DetailHeader');
  expect(ownerOf('detail-layout__evidence')?.component).toBe('DetailLayout');
  expect(ownerOf('held')?.component).toBe('Held');
});

test('ownerOf_WithClassesOfComponentsThatDoNotExist_ShouldFindNoOwner', () => {
  for (const c of ['view-scroll', 'view-tabs', 'alert', 'spinner']) {
    expect(ownerOf(c)).toBeUndefined();
  }
});

test('ownerOf_WithClassPagesStillHandWrite_ShouldFindNoOwnerAndListItAsDebt', () => {
  for (const c of ['md-count', 'muted']) {
    expect(ownerOf(c)).toBeUndefined();
    expect(Object.hasOwn(KNOWN_CROSS_FILE_REPEATS, c)).toBe(true);
  }
});

test('ownerOf_WithColourWords_ShouldFindNoOwner', () => {
  for (const generic of ['success', 'warning', 'danger', 'info', 'default', 'neutral', 'error']) expect(ownerOf(generic)).toBeUndefined();
});

describe('classValueTokens', () => {
  test('classValueTokens_WithStaticString_ShouldReturnEachClass', () => {
    expect(classValueTokens('"a  b\nc"')).toEqual(['a', 'b', 'c']);
    expect(classValueTokens("'a b'")).toEqual(['a', 'b']);
    expect(classValueTokens('plain')).toEqual(['plain']);
  });

  test('classValueTokens_WithInterpolatedString_ShouldKeepStaticClassesAndDropPartialNames', () => {
    expect(classValueTokens('"badge {variant}"')).toEqual(['badge']);
    expect(classValueTokens('"badge-{variant} x"')).toEqual(['x']);
    expect(classValueTokens('"{a}b c{d}"')).toEqual([]);
    expect(classValueTokens('"a {on ? \'b c\' : \'d\'} e"')).toEqual(['a', 'e', 'b', 'c', 'd']);
  });

  test('classValueTokens_WithClassExpression_ShouldReadStringsArraysTemplatesAndObjectKeys', () => {
    expect(classValueTokens("{['tab', { active: on }]}")).toEqual(['tab', 'active']);
    expect(classValueTokens("{{ 'fx-scroll': on, other: x }}")).toEqual(['fx-scroll', 'other']);
    expect(classValueTokens('{on ? "a b" : "c"}')).toEqual(['a', 'b', 'c']);
    expect(classValueTokens('{`panel ${kind} wide`}')).toEqual(['panel', 'wide']);
    expect(classValueTokens('{`x-${kind}`}')).toEqual([]);
    expect(classValueTokens('{cls}')).toEqual([]);
  });

  test('classValueTokens_WithStringComparedInAnExpression_ShouldNotTreatItAsAClass', () => {
    expect(classValueTokens("{[kind === 'tabs' && 'on', mode !== 'fx-scroll' ? 'a' : 'b']}")).toEqual(['on', 'a', 'b']);
    expect(classValueTokens("{{ active: 'x' == kind }}")).toEqual(['active']);
  });

  test('classValueTokens_WithTernary_ShouldNotTreatItAsAnObjectKey', () => {
    expect(classValueTokens("{on ? 'a' : 'b'}")).toEqual(['a', 'b']);
    expect(classValueTokens("{[flag ? x : y, 'z']}")).toEqual(['z']);
  });
});

test('classValueTokens_WithStringPassedToAFunctionCall_ShouldNotTreatItAsAClass', () => {
  expect(classValueTokens(`{has(x, 'probe-arg') ? 'a' : 'b'}`)).toEqual(['a', 'b']);
  expect(classValueTokens(`{path.startsWith('/vendors') ? 'on' : 'off'}`)).toEqual(['on', 'off']);
  expect(classValueTokens(`{{ selected: ids.includes('x') }}`)).toEqual(['selected']);
  expect(classValueTokens(`{lineClasses('before', step, i, steps.length)}`)).toEqual([]);
  expect(classValueTokens(`{path.startsWith('/vendors')}`)).toEqual([]);
});

test('classValueTokens_WithNestedOrChainedCallArguments_ShouldNotTreatThemAsClasses', () => {
  expect(classValueTokens(`{outer(inner('deep'), [ 'in-array' ])}`)).toEqual([]);
  expect(classValueTokens(`{list[0]('arg')}`)).toEqual([]);
  expect(classValueTokens(`{make()('arg')}`)).toEqual([]);
});

test('classValueTokens_WithObjectInsideACall_ShouldNotTreatItsKeysAsClasses', () => {
  expect(classValueTokens(`{fn({ a: 1 }) ? 'x' : 'y'}`)).toEqual(['x', 'y']);
});

test('classValueTokens_WithStringInATernaryCondition_ShouldReturnOnlyTheResults', () => {
  expect(classValueTokens(`{'x' in obj ? 'a' : 'b'}`)).toEqual(['a', 'b']);
  expect(classValueTokens(`{['k', flag === 'q' ? 'a' : 'b']}`)).toEqual(['k', 'a', 'b']);
  expect(classValueTokens(`{outer ? 'ya' : other ? 'yb' : 'yc'}`)).toEqual(['ya', 'yb', 'yc']);
});

test('classValueTokens_WithClassObject_ShouldReturnKeysNotValues', () => {
  expect(classValueTokens(`{{ active: 'x' in obj }}`)).toEqual(['active']);
  expect(classValueTokens(`{{ active: flag && 'x' }}`)).toEqual(['active']);
  expect(classValueTokens(`{{ 'fx-scroll': on, other: x ? 'p' : 'q' }}`)).toEqual(['fx-scroll', 'other']);
  expect(classValueTokens(`{{ a: x ? 'p' : 'q', b: y }}`)).toEqual(['a', 'b']);
  expect(classValueTokens(`{{ 'quoted-key': a ? 'b' : 'c' }}`)).toEqual(['quoted-key']);
  expect(classValueTokens(`{{ a: { b: 'z' } }}`)).toEqual(['a']);
  expect(classValueTokens(`{[{ a: on && 'v' }, 'z']}`).sort()).toEqual(['a', 'z']);
  expect(classValueTokens(`{['tab', { active: tab.key === activeKey }]}`)).toEqual(['tab', 'active']);
});

test('classValueTokens_WithStringUsedAsAMemberAccessKey_ShouldNotTreatItAsAClass', () => {
  expect(classValueTokens(`{obj['x'] ? 'a' : 'b'}`)).toEqual(['a', 'b']);
  expect(classValueTokens(`{['k', obj['x']]}`)).toEqual(['k']);
  expect(classValueTokens(`{['k', matrix[a]['x']]}`)).toEqual(['k']);
  expect(classValueTokens(`{{ active: obj['x'] }}`)).toEqual(['active']);
  expect(classValueTokens(`{list[0] && 'c'}`)).toEqual(['c']);
});

test('classValueTokens_WithArrayLiteralAfterAnOperatorOrBracket_ShouldReturnItsClasses', () => {
  expect(classValueTokens(`{['a', 'b']}`)).toEqual(['a', 'b']);
  expect(classValueTokens(`{[a, ['b']]}`)).toEqual(['b']);
  expect(classValueTokens(`{cond ? ['a'] : ['b']}`)).toEqual(['a', 'b']);
  expect(classValueTokens(`{on && ['a', 'b']}`)).toEqual(['a', 'b']);
});

test('classValueTokens_WithStringConcatenation_ShouldReturnTheLiteralAndTheTernaryResults', () => {
  expect(classValueTokens(`{'x ' + (on ? 'a' : 'b')}`)).toEqual(['x', 'a', 'b']);
  expect(classValueTokens(`{'x ' + (on ? 'a' : 'b') + ' y'}`)).toEqual(['x', 'a', 'b', 'y']);
});

test('classifyRepeats_WithSameObjectValueOrLookupStringInTwoPages_ShouldNotReportItAsARepeat', () => {
  const page = (arg: string) => `<div class={{ active: flag && '${arg}' }}>a</div><i class={obj['${arg}'] ? 'on' : ''}>b</i>`;
  expect(repeatReport({ [PAGE_A]: page('probe-val'), [PAGE_B]: page('probe-val') }).failing.map((f) => f.token).sort()).toEqual(['active', 'on']);
});

test('classValueTokens_WithStringsNextToACall_ShouldStillReturnThem', () => {
  expect(classValueTokens(`{['search-launcher', className].filter(Boolean).join(' ')}`)).toEqual(['search-launcher']);
  expect(classValueTokens(`{[has(x, 'arg') && 'c', on ? 'a' : 'b']}`)).toEqual(['c', 'a', 'b']);
  expect(classValueTokens(`{['tab', { 'signing-in': h.isSigningInWith(provider.id) }]}`)).toEqual(['tab', 'signing-in']);
});

test('classValueTokens_WithGroupingParentheses_ShouldNotTreatThemAsACall', () => {
  expect(classValueTokens(`{on && ('grouped')}`)).toEqual(['grouped']);
  expect(classValueTokens(`{[(on ? 'a' : 'b')]}`)).toEqual(['a', 'b']);
  expect(classValueTokens(`{cond ? ('a') : ('b')}`)).toEqual(['a', 'b']);
});

test('classValueTokens_WithCallInsideAQuotedValueOrTemplate_ShouldNotTreatItsArgumentsAsClasses', () => {
  expect(classValueTokens(`"foo{has(x, 'arg') ? ' bar' : ''}"`)).toEqual(['foo', 'bar']);
  expect(classValueTokens('{`x ${has(a, \'q\') ? \'r\' : \'s\'} y`}').sort()).toEqual(['r', 's', 'x', 'y']);
});

test('extractClassAttributes_WithClassFromAFunctionCall_ShouldYieldNoClasses', () => {
  const source = [
    `<span class={lineClasses('before', step, i, steps.length)}></span>`,
    `<span class="stepper-item__point"></span>`,
    `<span class={lineClasses('after', step, i, steps.length)}></span>`,
  ].join('\n');
  expect(tokens(source)).toEqual([[], ['stepper-item__point'], []]);
});

test('classifyRepeats_WithSameCallArgumentInTwoPages_ShouldNotReportItAsARepeat', () => {
  const page = (arg: string) => `<div class={has(x, '${arg}') ? 'on' : ''}>a</div>`;
  expect(repeatReport({ [PAGE_A]: page('probe-arg'), [PAGE_B]: page('probe-arg') }).failing.map((f) => f.token)).toEqual(['on']);
  const noResult = (arg: string) => `<div class={has(x, '${arg}')}>a</div>`;
  expect(repeatReport({ [PAGE_A]: noResult('probe-arg'), [PAGE_B]: noResult('probe-arg') }).failing).toEqual([]);
});

describe('classValueTokens', () => {
  // WHY: known blind spots, pinned so a change to them is deliberate; reviewing-code, "What the
  // validator cannot see".
  test('classValueTokens_WithInlineLookupObject_ShouldYieldItsKeysNotTheMappedClasses', () => {
    expect(classValueTokens(`{({ primary: 'btn-p', danger: 'btn-d' })[kind]}`)).toEqual(['primary', 'danger']);
    expect(classValueTokens(`{{ primary: 'btn-p', danger: 'btn-d' }[kind]}`)).toEqual(['primary', 'danger']);
  });

  test('classValueTokens_WithShorthandObjectKey_ShouldNotSeeTheClass', () => {
    expect(classValueTokens(`{{ active }}`)).toEqual([]);
    expect(classValueTokens(`{{ active, hidden }}`)).toEqual([]);
    expect(classValueTokens(`{{ a: x, b }}`)).toEqual(['a']);
    expect(classValueTokens(`{['row', { active }]}`)).toEqual(['row']);
    expect(classValueTokens(`{{ 'is-on': on, shorthand }}`)).toEqual(['is-on']);
  });
});

test('classValueTokens_WithClassBeforeAnInterpolationAppendingWholeClasses_ShouldKeepIt', () => {
  expect(classValueTokens(`"foo{on ? ' bar' : ''}"`)).toEqual(['foo', 'bar']);
  expect(classValueTokens(`"combobox-option{isHighlighted ? ' combobox-option--highlighted' : ''}"`)).toEqual([
    'combobox-option',
    'combobox-option--highlighted',
  ]);
});

test('classValueTokens_WithEmptyOrWhitespaceLedLiterals_ShouldKeepTheGluedClass', () => {
  expect(classValueTokens(`"foo{on ? '' : ''}"`)).toEqual(['foo']);
  expect(classValueTokens(`"foo{on ? '\tbar' : ''}"`)).toEqual(['foo', 'bar']);
});

test('classValueTokens_WithStaticClassesAroundAGluedInterpolation_ShouldKeepThemAll', () => {
  expect(classValueTokens(`"a b{x ? ' c' : ''} d"`)).toEqual(['a', 'b', 'd', 'c']);
});

test('classValueTokens_WithNameBuiltByTheInterpolation_ShouldSkipIt', () => {
  expect(classValueTokens('"btn-{variant}"')).toEqual([]);
  expect(classValueTokens('"btn btn-{variant}"')).toEqual(['btn']);
  expect(classValueTokens(`"panel-notice--{severity}"`)).toEqual([]);
});

test('classValueTokens_WithNameCompletedByALiteralThatIsNotWhitespaceLed_ShouldSkipIt', () => {
  expect(classValueTokens(`"btn-{on ? 'a' : 'b'}"`)).toEqual([]);
  expect(classValueTokens(`"tone-{on ? 'ok' : 'bad'}"`)).toEqual([]);
  expect(classValueTokens(`"btn-{on ? ' a' : 'b'}"`)).toEqual(['a']);
  expect(classValueTokens(`"btn-{on ? 'a x' : 'b'}"`)).toEqual(['x']);
});

test('classValueTokens_WithNameBuiltFromAVariable_ShouldNeverCompleteIt', () => {
  expect(classValueTokens(`"col-{span ?? ''}"`)).toEqual([]);
  expect(classValueTokens(`"badge-{variant || ''}"`)).toEqual([]);
  expect(classValueTokens(`"icon-{on ? '' : name}"`)).toEqual([]);
  expect(classValueTokens(`"foo{on ? ' a' : variant}"`)).toEqual(['a']);
  expect(classValueTokens(`"foo{join(' ', parts)}"`)).toEqual([]);
});

test('classValueTokens_WithVariableOnAnyBranch_ShouldNotCompleteTheGluedClass', () => {
  expect(classValueTokens(`"foo{on ? variant : ' a'}"`)).toEqual(['a']);
  expect(classValueTokens(`"foo{a ? ' x' : b ? ' y' : z}"`)).toEqual(['x', 'y']);
  expect(classValueTokens(`"foo{a ? b ? ' x' : z : ''}"`)).toEqual(['x']);
  expect(classValueTokens(`"foo{on ? ' a' : fallback()}"`)).toEqual(['a']);
  expect(classValueTokens(`"foo{on ? 'a' : ''}"`)).toEqual([]);
});

test('classValueTokens_WithNestedTernaryOfLiterals_ShouldKeepTheGluedClass', () => {
  expect(classValueTokens(`"foo{a ? ' x' : b ? ' y' : ''}"`)).toEqual(['foo', 'x', 'y']);
  expect(classValueTokens(`"foo{a ? b ? ' x' : '' : ''}"`)).toEqual(['foo', 'x']);
  expect(classValueTokens(`"foo{a ? (b ? ' x' : ' y') : ''}"`)).toEqual(['foo', 'x', 'y']);
});

test('classValueTokens_WithAndOperator_ShouldKeepTheGluedClassOnlyForAWhitespaceLedLiteral', () => {
  expect(classValueTokens(`"foo{on && ' bar'}"`)).toEqual(['foo', 'bar']);
  expect(classValueTokens(`"foo{a && b && ' bar'}"`)).toEqual(['foo', 'bar']);
  expect(classValueTokens(`"foo{on && bar}"`)).toEqual([]);
  expect(classValueTokens(`"foo{on && 'bar'}"`)).toEqual([]);
});

test('classValueTokens_WithUnparenthesisedNullishInTheCondition_ShouldNotTreatItAsTheTernary', () => {
  expect(classValueTokens(`"foo{a ?? b ? ' x' : ''}"`)).toEqual(['foo', 'x']);
  expect(classValueTokens(`"foo{a ?? b ?? c ? ' x' : ''}"`)).toEqual(['foo', 'x']);
});

test('classValueTokens_WithNullishOptionalChainOrCallInTheCondition_ShouldReadOnlyTheResults', () => {
  expect(classValueTokens(`"foo{(a ?? b) ? ' x' : ''}"`)).toEqual(['foo', 'x']);
  expect(classValueTokens(`"foo{a?.b ? ' x' : ''}"`)).toEqual(['foo', 'x']);
  expect(classValueTokens(`"foo{isOpen(x, ' ') ? ' x' : ''}"`)).toEqual(['foo', 'x']);
});

test('classValueTokens_WithTemplateLiteralResult_ShouldCompleteOnlyWithoutSubstitutions', () => {
  expect(classValueTokens('"foo{on ? ` bar` : \'\'}"')).toEqual(['foo', 'bar']);
  expect(classValueTokens('"foo{on ? ` ${kind}` : \'\'}"')).toEqual([]);
});

test('classValueTokens_WithTokenEndingInDashOrUnderscore_ShouldNeverCompleteIt', () => {
  expect(classValueTokens(`"icon-{on ? ' a' : ''}"`)).toEqual(['a']);
  expect(classValueTokens(`"icon_{on ? ' a' : ''}"`)).toEqual(['a']);
  expect(classValueTokens(`"x icon-{on ? ' a' : ''}"`)).toEqual(['x', 'a']);
  expect(classValueTokens(`"x icon{on ? ' a' : ''}"`)).toEqual(['x', 'icon', 'a']);
});

test('classifyRepeats_WithSameBuiltNameInTwoPages_ShouldNotReportItAsARepeat', () => {
  const r = repeatReport({
    [PAGE_A]: `<div class="probe-col-{span ?? ''}">a</div>`,
    [PAGE_B]: `<div class="probe-col-{span ?? ''}">b</div>`,
  });
  expect(r.failing).toEqual([]);
  expect(repeatTokens(`<div class="probe-col-{span ?? ''}">a</div>`).size).toBe(0);
});

test('classValueTokens_WithTokenAfterTheBrace_ShouldDropIt', () => {
  expect(classValueTokens(`"foo{on ? ' bar' : ''}baz"`)).toEqual(['foo']);
  expect(classValueTokens(`"{on ? 'bar ' : ''}foo"`)).toEqual(['bar']);
  expect(classValueTokens('"{cond}foo"')).toEqual([]);
});

test('classValueTokens_WithClassGluedToAnInterpolation_ShouldBeSeenByTheOwnerAndRepeatChecks', () => {
  const page = '<div class="fx-scroll{on ? \' wide\' : \'\'}">x</div>';
  expect(found(page)).toEqual(['1:Scroller:fx-scroll']);
  const r = repeatReport({
    [PAGE_A]: '<div class="vendor-row{on ? \' on\' : \'\'}">a</div>',
    [PAGE_B]: '<div class="vendor-row{x ? \' off\' : \'\'}">b</div>',
  });
  expect(r.failing.map((f) => f.token)).toEqual(['vendor-row']);
});

describe('classValueTokens', () => {
  test('classValueTokens_WithCommentAboveAnObjectKey_ShouldKeepTheKey', () => {
    expect(classValueTokens('{{\n  // why\n  active: on,\n}}')).toEqual(['active']);
    expect(classValueTokens('{{\n  /* why */\n  active: on,\n}}')).toEqual(['active']);
  });

  test('classValueTokens_WithWordOrColonInAComment_ShouldNotTreatItAsAClass', () => {
    expect(classValueTokens('{{\n  // old, gone: true\n  live: on,\n}}')).toEqual(['live']);
    expect(classValueTokens("{{\n  // 'ghost' was removed\n  live: on,\n}}")).toEqual(['live']);
  });

  test('classValueTokens_WithApostropheInAComment_ShouldNotHideWhatFollows', () => {
    expect(classValueTokens("{[\n  // don't remove\n  has('arg') ? 'a' : 'b',\n]}")).toEqual(['a', 'b']);
    expect(classValueTokens('"x {on ? \' y\' : \'\' /* it\'s fine */}"')).toEqual(['x', 'y']);
  });

  test('classValueTokens_WithDoubleSlashInsideAString_ShouldNotTreatItAsAComment', () => {
    expect(classValueTokens("{['https://x//y', on && 'real']}")).toEqual(['https://x//y', 'real']);
  });
});

describe('classValueTokens', () => {
  test('classValueTokens_WithLiteralJoinedByPlus_ShouldTreatItAsPartOfABuiltName', () => {
    expect(classValueTokens("{'btn-' + variant}")).toEqual([]);
    expect(classValueTokens("{variant + '-large'}")).toEqual([]);
    expect(classValueTokens("{'btn-' + (on ? 'a' : 'b')}")).toEqual(['a', 'b']);
  });

  test('classValueTokens_WithSpaceEdgedLiteralJoinedByPlus_ShouldReturnItsWholeClasses', () => {
    expect(classValueTokens("{'a ' + variant}")).toEqual(['a']);
    expect(classValueTokens("{variant + ' b'}")).toEqual(['b']);
    expect(classValueTokens("{'a ' + (on ? 'b' : '')}")).toEqual(['a', 'b']);
  });

  test('classValueTokens_WithOptionalCallArgumentOrOptionalMemberKey_ShouldNotTreatThemAsClasses', () => {
    expect(classValueTokens("{fn?.('x')}")).toEqual([]);
    expect(classValueTokens("{obj?.['k']}")).toEqual([]);
    expect(classValueTokens("{[has?.('arg') ? 'a' : 'b']}")).toEqual(['a', 'b']);
  });

  test('classValueTokens_WithLeftSideOfIn_ShouldNotTreatItAsAClass', () => {
    expect(classValueTokens("{'x' in obj && 'c'}")).toEqual(['c']);
    expect(classValueTokens("{{ active: 'x' in obj }}")).toEqual(['active']);
  });
});

describe('extractClassAttributes', () => {
  test('extractClassAttributes_WithClassOnElementsAndComponents_ShouldFindBoth', () => {
    const source = '<div class="a b">\n  <Flex class="c" gap="small">x</Flex>\n</div>';
    expect(extractClassAttributes(source).map((a) => `${a.line}:${a.tag}:${a.tokens.join(',')}`)).toEqual(['1:div:a,b', '2:Flex:c']);
  });

  test('extractClassAttributes_WithClassDirective_ShouldTreatItAsAClass', () => {
    expect(tokens('<div class:fx-scroll={on} class:other>x</div>')).toEqual([['fx-scroll'], ['other']]);
  });

  test('extractClassAttributes_WithMultiLineClassAttribute_ShouldReportItsFirstAndLastLine', () => {
    const [a] = extractClassAttributes('<div\n  class="a\n    b"\n  id="x"\n>');
    expect(a).toMatchObject({ line: 2, endLine: 3, tagLine: 1, tokens: ['a', 'b'] });
  });

  test('extractClassAttributes_WithScriptStyleAndComments_ShouldNotReadThemAsMarkup', () => {
    const source = [
      '<script lang="ts">',
      '  const c = \'<div class="fx-scroll">\';',
      '</script>',
      '<!-- <div class="fx-scroll"> -->',
      '<style>.fx-scroll { color: red }</style>',
      '<p class="real">x</p>',
    ].join('\n');
    expect(tokens(source)).toEqual([['real']]);
  });

  test('extractClassAttributes_WithProseApostrophesAndExpressionsInText_ShouldKeepScanning', () => {
    const source = "<p>don't {a < b ? 'x' : 'y'} it's</p>\n<div class=\"after\">z</div>\n{#if a > b}<i class=\"c\"></i>{/if}";
    expect(tokens(source)).toEqual([['after'], ['c']]);
  });

  test('extractClassAttributes_WithArrowFunctionOrNestedBraceInAnotherAttribute_ShouldFindTheClassAfterIt', () => {
    const source = '<button onclick={() => go({ a: 1 })} class="x">go</button>\n<Foo title="a > b" class="y" />';
    expect(tokens(source)).toEqual([['x'], ['y']]);
  });

  test('extractClassAttributes_WithQuotedValueContainingTheSameQuote_ShouldReadItWhole', () => {
    expect(tokens('<Foo class="{ok ? "a" : "b"}" id="i" />')).toEqual([['a', 'b']]);
  });

  test('extractClassAttributes_WithEachSnippetAndRenderBlocks_ShouldSkipThemAsExpressions', () => {
    const source = '{#each rows as r (r.id)}\n  <li class="row">{r.name}</li>\n{/each}\n{#snippet s(a: string)}<b class="in"></b>{/snippet}\n{@render s("x")}';
    expect(tokens(source)).toEqual([['row'], ['in']]);
  });
});

describe('findComponentClasses', () => {
  test('findComponentClasses_WithOwnedClassOnAnElement_ShouldFlagIt', () => {
    expect(found('<div class="fx-frame__lead">x</div>')).toEqual(['1:Frame:fx-frame__lead']);
    expect(found('<div class="fx-scroll">x</div>')).toEqual(['1:Scroller:fx-scroll']);
  });

  test('findComponentClasses_WithOwnedClassPassedToAComponent_ShouldFlagIt', () => {
    expect(found('<Flex class="fx-frame__controls" gap="small">x</Flex>')).toEqual(['1:Frame:fx-frame__controls']);
  });

  test('findComponentClasses_WithOwnedClassInAnExpressionDirectiveOrInterpolatedString_ShouldFlagIt', () => {
    expect(found("<div class={['fx-scroll', { x: on }]}>a</div>")).toEqual(['1:Scroller:fx-scroll']);
    expect(found('<div class:fx-scroll={on}>a</div>')).toEqual(['1:Scroller:fx-scroll']);
    expect(found('<span class="fx-gauge {tone}">1</span>')).toEqual(['1:Gauge:fx-gauge']);
    expect(found('<span class="fx-count" data-testid="n">1</span>')).toEqual(['1:Counter:fx-count']);
  });

  test('findComponentClasses_WithSeveralOwnedClassesInOneAttribute_ShouldReportOneFindingPerOwner', () => {
    expect(found('<div class="fx-frame fx-frame--single-row fx-frame--title-yields">x</div>')).toEqual([
      '1:Frame:fx-frame,fx-frame--single-row,fx-frame--title-yields',
    ]);
    expect(found('<div class="fx-scroll fx-strip">x</div>')).toEqual(['1:Scroller:fx-scroll', '1:Strip:fx-strip']);
  });

  test('findComponentClasses_WithFinding_ShouldNameTheOwningComponentAndItsFile', () => {
    const [f] = find(PAGE, '<div class="fx-frame__lead">x</div>');
    expect(describeOwner(f)).toBe('`fx-frame__lead` belongs to `Frame` (src/lib/components/layout/Frame.svelte)');
    const [g] = find(PAGE, '<div class="fx-frame fx-frame__lead">x</div>');
    expect(describeOwner(g)).toBe(
      '`fx-frame`, `fx-frame__lead` belong to `Frame` (src/lib/components/layout/Frame.svelte)',
    );
  });

  test('findComponentClasses_WithUnownedClasses_ShouldFindNothing', () => {
    expect(found('<p class="field-hint">x</p><span class="success">ok</span>')).toEqual([]);
    expect(found("<Button class={['tab', { active }]}>x</Button>")).toEqual([]);
  });

  test('findComponentClasses_WithFileInTheComponentLayer_ShouldFindNothing', () => {
    expect(find('src/lib/components/layout/Frame.svelte', '<div class="fx-frame">x</div>')).toEqual([]);
    expect(find('src/lib/components/dashboard/DashboardCard.svelte', '<span class="fx-gauge">1</span>')).toEqual([]);
  });

  test('findComponentClasses_WithUsesOnAnyLine_ShouldFlagEveryOne', () => {
    const source = ['<div class="fx-frame">', '  <h1>x</h1>', '</div>', '<div class="fx-scroll">', '</div>'].join('\n');
    expect(found(source)).toEqual(['1:Frame:fx-frame', '4:Scroller:fx-scroll']);
  });

  test('findComponentClasses_WithMultiLineClassAttribute_ShouldReportItsFirstLine', () => {
    expect(found('<div\n  class="a\n    fx-scroll"\n>x</div>')).toEqual(['2:Scroller:fx-scroll']);
  });

  test('findComponentClasses_WithReviewedCommentAboveTheElement_ShouldStillFlagIt', () => {
    const source = '<!-- component-class: reviewed - the share view needs a bare scroll box -->\n<div class="fx-scroll">x</div>';
    expect(found(source)).toEqual(['2:Scroller:fx-scroll']);
    const multiLine = '<!-- component-class: reviewed - why -->\n<div\n  id="x"\n  class="fx-scroll"\n>y</div>';
    expect(found(multiLine)).toEqual(['4:Scroller:fx-scroll']);
  });
});

describe('countComponentClasses', () => {
  test('countComponentClasses_WithOwnedUsesUnderAReviewedComment_ShouldCountEveryUseByComponent', () => {
    const source = [
      '<div class="fx-scroll">',
      '<div class="fx-frame fx-frame__lead"></div>',
      '<!-- component-class: reviewed - why -->',
      '<div class="fx-pinned"></div>',
      '</div>',
    ].join('\n');
    expect(count(PAGE, source)).toEqual({ byComponent: { Scroller: 1, Frame: 1, Pinned: 1 }, total: 3 });
  });

  test('countComponentClasses_WithFileInTheComponentLayer_ShouldCountNothing', () => {
    expect(count('src/lib/components/layout/Scroller.svelte', '<div class="fx-scroll"></div>').total).toBe(0);
  });
});

describe('extractComponentClassUses', () => {
  test('extractComponentClassUses_WithSeveralUses_ShouldKeepSourceOrderAndEachOwner', () => {
    const found = uses('<div class="fx-scroll"><span class="fx-gauge--accent">1</span></div>');
    expect(found.map((u) => `${u.line}:${u.owner.component}`)).toEqual(['1:Scroller', '1:Gauge']);
  });
});

const repeatReport = (
  sources: Record<string, string>,
  debt: Parameters<typeof classifyRepeats>[1] = {},
  owners?: readonly ClassOwner[],
) =>
  classifyRepeats(
    findCrossFileRepeats(new Map(Object.entries(sources).map(([path, source]) => [path, repeatTokens(source)])), owners),
    debt,
  );
const PAGE_A = 'src/lib/pages/vendors/VendorsPage.svelte';
const PAGE_B = 'src/lib/pages/documents/DocumentsPage.svelte';
const COMP_A = 'src/lib/components/vendors/VendorRow.svelte';
const COMP_B = 'src/lib/components/documents/DocumentRow.svelte';

describe('isRepeatScanPath', () => {
  test('isRepeatScanPath_WithSvelteFileUnderSrc_ShouldScanItComponentsIncluded', () => {
    expect(isRepeatScanPath('src/lib/pages/vendors/VendorsPage.svelte')).toBe(true);
    expect(isRepeatScanPath('src/lib/components/layout/Tabs.svelte')).toBe(true);
    expect(isRepeatScanPath('src/lib/components/elements/Button.svelte')).toBe(true);
    expect(isRepeatScanPath('src/routes/+layout.svelte')).toBe(true);
    expect(isRepeatScanPath('src/lib/reactiveQueryHandlers/a.svelte.ts')).toBe(false);
    expect(isRepeatScanPath('scripts/Thing.svelte')).toBe(false);
  });
});

describe('classifyRepeats', () => {
  test('classifyRepeats_WithNewRepeatAcrossTwoPages_ShouldFail', () => {
    const r = repeatReport({
      [PAGE_A]: '<div class="vendor-row">a</div>',
      [PAGE_B]: '<div class="vendor-row">b</div>',
    });
    expect(r.failing.map((f) => f.token)).toEqual(['vendor-row']);
    expect(r.failing[0].files).toEqual([PAGE_B, PAGE_A]);
    expect(r.known).toEqual([]);
  });

  test('classifyRepeats_WithNewRepeatAcrossTwoComponents_ShouldFail', () => {
    const r = repeatReport({
      [COMP_A]: '<span class="vendor-row">a</span>',
      [COMP_B]: '<span class="vendor-row">b</span>',
    });
    expect(r.failing.map((f) => f.token)).toEqual(['vendor-row']);
  });

  test('classifyRepeats_WithPageAndComponentWritingTheSameClass_ShouldFail', () => {
    const r = repeatReport({ [PAGE_A]: '<div class="vendor-row">a</div>', [COMP_A]: '<div class="vendor-row">b</div>' });
    expect(r.failing.map((f) => f.token)).toEqual(['vendor-row']);
  });

  test('classifyRepeats_WithEveryClassShapeRepeated_ShouldFailEachClass', () => {
    const a = [
      '<div class:vendor-row={on}>',
      "<div class={['vendor-cell', { 'vendor-pill': on }]}>",
      '<Flex class="vendor-flex">',
      '<p class={`vendor-tpl ${kind}`}>',
      "<p class={on ? 'vendor-yes' : 'vendor-no'}>",
    ].join('\n');
    const b = [
      '<span class:vendor-row={on}>',
      "<span class={['vendor-cell', { 'vendor-pill': on }]}>",
      '<Stack class="vendor-flex">',
      '<i class={`vendor-tpl ${kind}`}>',
      "<i class={on ? 'vendor-yes' : 'vendor-no'}>",
    ].join('\n');
    const r = repeatReport({ [PAGE_A]: a, [PAGE_B]: b });
    expect(r.failing.map((f) => f.token).sort()).toEqual(
      ['vendor-cell', 'vendor-flex', 'vendor-no', 'vendor-pill', 'vendor-row', 'vendor-tpl', 'vendor-yes'].sort(),
    );
  });

  test('classifyRepeats_WithTokenInOnlyOneFile_ShouldPass', () => {
    expect(repeatReport({ [PAGE_A]: '<div class="vendor-row">a</div>', [PAGE_B]: '<div class="other-row">b</div>' }).failing).toEqual([]);
  });

  test('classifyRepeats_WithClassWrittenTwiceInOneFile_ShouldPass', () => {
    expect(repeatReport({ [PAGE_A]: '<div class="vendor-row">a</div>\n<div class="vendor-row">b</div>' }).failing).toEqual([]);
  });

  test('classifyRepeats_WithClassOnlyInCommentsScriptsOrStyles_ShouldPass', () => {
    const r = repeatReport({
      [PAGE_A]: '<div class="vendor-row">a</div>',
      [PAGE_B]: [
        '<!-- <div class="vendor-row"> -->',
        "<script>const c = '<div class=\"vendor-row\">';</script>",
        '<style>.vendor-row { color: red }</style>',
        '<p class="real">x</p>',
      ].join('\n'),
    });
    expect(r.failing).toEqual([]);
  });

  test('classifyRepeats_WithReviewedCommentAboveTheElement_ShouldStillFail', () => {
    const marked = '<!-- component-class: reviewed - one-off scratch box -->\n<div class="vendor-row">b</div>';
    expect(repeatReport({ [PAGE_A]: '<div class="vendor-row">a</div>', [PAGE_B]: marked }).failing.map((f) => f.token)).toEqual(['vendor-row']);
  });

  test('classifyRepeats_WithDebtToken_ShouldWarnWithItsSliceInsteadOfFailing', () => {
    const r = repeatReport(
      { [PAGE_A]: '<div class="vendor-row">a</div>', [PAGE_B]: '<div class="vendor-row">b</div>' },
      { 'vendor-row': 3 },
    );
    expect(r.failing).toEqual([]);
    expect(r.known.map((k) => `${k.token}:${k.slice}`)).toEqual(['vendor-row:3']);
    expect(r.stale).toEqual([]);
  });

  test('classifyRepeats_WithAnotherRepeatBesideADebtToken_ShouldStillFail', () => {
    const r = repeatReport(
      { [PAGE_A]: '<div class="vendor-row vendor-col">a</div>', [PAGE_B]: '<div class="vendor-row vendor-col">b</div>' },
      { 'vendor-row': 3 },
    );
    expect(r.failing.map((f) => f.token)).toEqual(['vendor-col']);
    expect(r.known.map((k) => k.token)).toEqual(['vendor-row']);
  });

  test('classifyRepeats_WithDebtEntryThatNoLongerRepeats_ShouldReportItStale', () => {
    const r = repeatReport({ [PAGE_A]: '<div class="vendor-row">a</div>', [PAGE_B]: '<div class="other">b</div>' }, { 'vendor-row': 3, gone: 2 });
    expect(r.stale).toEqual([
      { token: 'vendor-row', slice: 3 },
      { token: 'gone', slice: 2 },
    ]);
    expect(r.failing).toEqual([]);
  });

  test('classifyRepeats_WithDebtEntryNowMappedAndConfinedToItsOwner_ShouldReportItStale', () => {
    const owners: ClassOwner[] = [{ component: 'VendorRow', path: COMP_A, classes: ['vendor-row'] }];
    const r = repeatReport({ [COMP_A]: '<div class="vendor-row">a</div>' }, { 'vendor-row': 3 }, owners);
    expect(r.stale).toEqual([{ token: 'vendor-row', slice: 3 }]);
  });
});

describe('classifyRepeats', () => {
  const OWNER = 'src/lib/components/layout/DataTable.svelte';
  const PART = 'src/lib/components/layout/DataTableHeader.svelte';
  const PART2 = 'src/lib/components/layout/DataTableRow.svelte';
  const owners: ClassOwner[] = [{ component: 'DataTable', path: OWNER, files: [PART, PART2], classes: ['data-table'] }];

  test('classifyRepeats_WithMappedTokenInItsOwnerAndDeclaredParts_ShouldPass', () => {
    const r = repeatReport(
      { [OWNER]: '<table class="data-table">a</table>', [PART]: '<thead class="data-table">b</thead>', [PART2]: '<tr class="data-table">c</tr>' },
      {},
      owners,
    );
    expect(r.failing).toEqual([]);
  });

  test('classifyRepeats_WithComponentOutsideTheOwnerFilesWritingAMappedClass_ShouldFailNamingOwnerAndLeak', () => {
    const LEAK = 'src/lib/components/layout/Other.svelte';
    const r = repeatReport({ [OWNER]: '<table class="data-table">a</table>', [LEAK]: '<div class="data-table">b</div>' }, {}, owners);
    expect(r.failing).toHaveLength(1);
    expect(r.failing[0]).toMatchObject({ token: 'data-table', leaks: [LEAK] });
    expect(r.failing[0].owner?.component).toBe('DataTable');
  });

  test('classifyRepeats_WithSiblingOfADeclaredPart_ShouldFail', () => {
    const SIBLING = 'src/lib/components/layout/DataTableFooter.svelte';
    const r = repeatReport({ [OWNER]: '<table class="data-table">a</table>', [SIBLING]: '<tfoot class="data-table">b</tfoot>' }, {}, owners);
    expect(r.failing.map((f) => f.token)).toEqual(['data-table']);
  });

  test('classifyRepeats_WithPageWritingAMappedClass_ShouldLeaveItToTheOwnerCheck', () => {
    const r = repeatReport({ [OWNER]: '<table class="data-table">a</table>', [PAGE_A]: '<table class="data-table">b</table>' }, {}, owners);
    expect(r.failing).toEqual([]);
    expect(find(PAGE_A, '<table class="data-table">b</table>', owners)).toHaveLength(1);
  });

  test('classifyRepeats_WithFamilyOwner_ShouldCoverItsModifiersAndElements', () => {
    const GAUGE = 'src/lib/components/elements/Gauge.svelte';
    const family: ClassOwner[] = [{ component: 'Gauge', path: GAUGE, classes: [], families: ['fx-gauge'] }];
    const ok = repeatReport({ [GAUGE]: '<span class="fx-gauge fx-gauge--accent">1</span>' }, {}, family);
    expect(ok.failing).toEqual([]);
    const leak = repeatReport(
      { [GAUGE]: '<span class="fx-gauge--accent">1</span>', 'src/lib/components/dashboard/Card.svelte': '<span class="fx-gauge--accent">2</span>' },
      {},
      family,
    );
    expect(leak.failing.map((f) => f.token)).toEqual(['fx-gauge--accent']);
  });
});

describe('checkRepo', () => {
  const OWNER = 'src/lib/components/layout/DataTable.svelte';
  const owners: ClassOwner[] = [{ component: 'DataTable', path: OWNER, classes: ['data-table'] }];
  const tree = (sources: Record<string, string>, debt: Record<string, Slice> = {}) =>
    checkRepo(new Map(Object.entries(sources)), { owners, debt });
  const clean = { [OWNER]: '<table class="data-table">a</table>', [PAGE_A]: '<p class="solo-a">x</p>', [PAGE_B]: '<p class="solo-b">y</p>' };

  test('checkRepo_WithCleanTree_ShouldExitZero', () => {
    const r = tree(clean);
    expect(r).toMatchObject({ failing: 0, exitCode: 0, ownerFindings: [] });
    expect(r.repeats.failing).toEqual([]);
    expect(r.scannedFiles).toBe(3);
    expect(r.ownerCheckedFiles).toBe(2);
  });

  test('checkRepo_WithOnlyKnownDebt_ShouldExitZero', () => {
    const r = tree({ ...clean, [PAGE_A]: '<p class="vendor-row">x</p>', [PAGE_B]: '<p class="vendor-row">y</p>' }, { 'vendor-row': 3 });
    expect(r.exitCode).toBe(0);
    expect(r.repeats.known.map((k) => k.token)).toEqual(['vendor-row']);
  });

  test('checkRepo_WithMappedClassInAPageOnAnyLine_ShouldExitOne', () => {
    const r = tree({ ...clean, [PAGE_A]: ['<p>old</p>', '<p>old</p>', '<table class="data-table">legacy</table>'].join('\n') });
    expect(r.exitCode).toBe(1);
    expect(r.ownerFindings.map((f) => `${f.path}:${f.line}:${f.component}`)).toEqual([`${PAGE_A}:3:DataTable`]);
  });

  test('checkRepo_WithMappedClassInAPage_ShouldReportItOnceByTheOwnerCheck', () => {
    const r = tree({ ...clean, [PAGE_A]: '<table class="data-table">legacy</table>' });
    expect(r.ownerFindings).toHaveLength(1);
    expect(r.repeats.failing).toEqual([]);
    expect(r.failing).toBe(1);
  });

  test('checkRepo_WithNewRepeatInPagesOrComponents_ShouldExitOne', () => {
    expect(tree({ ...clean, [PAGE_A]: '<p class="vendor-row">x</p>', [PAGE_B]: '<p class="vendor-row">y</p>' }).exitCode).toBe(1);
    expect(tree({ ...clean, [COMP_A]: '<p class="vendor-row">x</p>', [COMP_B]: '<p class="vendor-row">y</p>' }).exitCode).toBe(1);
  });

  test('checkRepo_WithStaleDebtEntry_ShouldExitOne', () => {
    const r = tree(clean, { 'vendor-row': 3 });
    expect(r.exitCode).toBe(1);
    expect(r.repeats.stale).toEqual([{ token: 'vendor-row', slice: 3 }]);
  });

  test('checkRepo_WithComponentOutsideTheOwnerFilesWritingAMappedClass_ShouldExitOne', () => {
    const r = tree({ ...clean, [COMP_A]: '<div class="data-table">x</div>' });
    expect(r.exitCode).toBe(1);
    expect(r.repeats.failing.map((f) => f.token)).toEqual(['data-table']);
    expect(r.ownerFindings).toEqual([]);
  });

  test('checkRepo_WithReviewedCommentAboveAMappedClass_ShouldExitOne', () => {
    const r = tree({ ...clean, [PAGE_A]: '<!-- component-class: reviewed - one-off -->\n<table class="data-table">x</table>' });
    expect(r.exitCode).toBe(1);
    expect(r.ownerFindings.map((f) => `${f.path}:${f.line}:${f.component}`)).toEqual([`${PAGE_A}:2:DataTable`]);
  });

  test('checkRepo_WithMappedClassesInTwoPages_ShouldCountUsesAndFailures', () => {
    const r = tree({ ...clean, [PAGE_A]: '<table class="data-table a">x</table>', [PAGE_B]: '<table class="data-table">y</table>' });
    expect(r.usesByComponent).toEqual({ DataTable: 2 });
    expect(r.failing).toBe(2);
  });
});

// WHY: the copy of the tree has no git repo, so nothing the script does can depend on what changed,
// and its passing run proves `bun run check` passes on the tree as it stands.
describe('validateComponentClasses', () => {
  const repo = resolve(import.meta.dir, '..');
  const run = (mutate: (dir: string) => void = () => {}) => runWith([], mutate);
  const runWith = (args: string[], mutate: (dir: string) => void = () => {}) => {
    const dir = mkdtempSync(join(tmpdir(), 'component-classes-'));
    try {
      cpSync(join(repo, 'scripts'), join(dir, 'scripts'), { recursive: true });
      cpSync(join(repo, 'src'), join(dir, 'src'), { recursive: true });
      mkdirSync(join(dir, 'src/lib/pages'), { recursive: true });
      mutate(dir);
      const out = Bun.spawnSync([process.execPath, 'run', join(dir, 'scripts/validate-component-classes.ts'), ...args], {
        cwd: dir,
        stdout: 'pipe',
        stderr: 'pipe',
      });
      return { code: out.exitCode, text: `${out.stdout.toString()}${out.stderr.toString()}` };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };

  test('validateComponentClasses_WithTheTreeAsItStands_ShouldExitZeroAndSummariseTheDebtInOneLine', () => {
    const { code, text } = run();
    expect(code).toBe(0);
    expect(text).not.toContain('::warning');
    expect(text).toContain(`${Object.keys(KNOWN_CROSS_FILE_REPEATS).length} entries in KNOWN_CROSS_FILE_REPEATS`);
    expect(text).toContain('0 new (failing), 0 stale debt entries (failing)');
    expect(text).toContain('Run with --detail to list each debt class.');
    expect(text).toMatch(/\d+ slice 4.*\d+ as touched/);
  });

  test('validateComponentClasses_WithDetailFlag_ShouldListEachDebtClassWithItsSlice', () => {
    const { code, text } = runWith(['--detail']);
    expect(code).toBe(0);
    const warnings = text.split('\n').filter((l) => l.startsWith('::warning'));
    expect(warnings).toHaveLength(Object.keys(KNOWN_CROSS_FILE_REPEATS).length);
    expect(text).toContain('`md-count` is written in');
    expect(text).toContain('VP-98 slice 4 removes it');
    expect(text).toContain('no slice owns it, it goes as its files are touched');
    expect(text).not.toContain('Run with --detail');
  });

  test('validateComponentClasses_WithMappedClassInAnExistingPage_ShouldExitOne', () => {
    const { code, text } = run((dir) => {
      const page = join(dir, 'src/lib/pages/legacy-copy-probe.svelte');
      writeFileSync(page, '<p>untouched line</p>\n<span class="held">legacy copy</span>\n');
    });
    expect(code).toBe(1);
    expect(text).toContain('::error file=src/lib/pages/legacy-copy-probe.svelte,line=2::[component-class] `held` belongs to `Held`');
  });

  test('validateComponentClasses_WithNewRepeatAcrossTwoPages_ShouldExitOne', () => {
    const { code, text } = run((dir) => {
      writeFileSync(join(dir, 'src/lib/pages/probe-a.svelte'), '<div class="vendor-row">a</div>\n');
      writeFileSync(join(dir, 'src/lib/pages/probe-b.svelte'), '<div class="vendor-row">b</div>\n');
    });
    expect(code).toBe(1);
    expect(text).toContain('`vendor-row` is written in 2 files');
    expect(text).toContain('Adding it to KNOWN_CROSS_FILE_REPEATS is not the fix');
  });

  test('validateComponentClasses_WithDebtClassInOneMoreFile_ShouldOnlyWarn', () => {
    const { code, text } = run((dir) => {
      writeFileSync(join(dir, 'src/lib/pages/probe-a.svelte'), '<p class="muted">a</p>\n');
      writeFileSync(join(dir, 'src/lib/pages/probe-b.svelte'), '<p class="muted">b</p>\n');
      writeFileSync(join(dir, 'src/lib/pages/probe-c.svelte'), '<p class="muted">c</p>\n');
    });
    expect(code).toBe(0);
    expect(text).toContain('0 new (failing)');
  });

  test('validateComponentClasses_WithStaleDebtEntry_ShouldExitOneAndSayToRemoveIt', () => {
    const header = 'export const KNOWN_CROSS_FILE_REPEATS: Readonly<Record<string, Slice>> = {\n';
    const { code, text } = run((dir) => {
      const rules = join(dir, 'scripts/componentClassRules.ts');
      const before = readFileSync(rules, 'utf8');
      expect(before).toContain(header);
      // WHY: inserted at the top so it works whichever entries the list holds.
      writeFileSync(rules, before.replace(header, `${header}  'no-longer-written-anywhere': 4,\n`));
      expect(readFileSync(rules, 'utf8')).not.toBe(before);
    });
    expect(code).toBe(1);
    expect(text).toContain('`no-longer-written-anywhere` (VP-98 slice 4) no longer repeats - remove from KNOWN_CROSS_FILE_REPEATS');
  });
});

test('knownCrossFileRepeats_WithEveryEntry_ShouldNameASliceOneToSixOrAsTouched', () => {
  for (const [token, slice] of Object.entries(KNOWN_CROSS_FILE_REPEATS)) {
    expect(token.length).toBeGreaterThan(0);
    expect([1, 2, 3, 4, 5, 6, 'as touched']).toContain(slice);
  }
});

test('knownCrossFileRepeats_WithNamedClasses_ShouldCarryTheSlicesTheOwnerNamed', () => {
  expect(KNOWN_CROSS_FILE_REPEATS['md-count']).toBe(4);
  expect(KNOWN_CROSS_FILE_REPEATS['view-toolbar__lead']).toBeUndefined();
  expect(KNOWN_CROSS_FILE_REPEATS['view-scroll']).toBeUndefined();
  expect(KNOWN_CROSS_FILE_REPEATS['select-wrapper']).toBe(6);
  expect(KNOWN_CROSS_FILE_REPEATS['text-input-field']).toBe(6);
  expect(Object.values(KNOWN_CROSS_FILE_REPEATS)).not.toContain(1);
  expect(Object.values(KNOWN_CROSS_FILE_REPEATS)).not.toContain(2);
  expect(KNOWN_CROSS_FILE_REPEATS.muted).toBe('as touched');
});

test('describeSlice_WithSliceOrAsTouched_ShouldSayWhatRemovesIt', () => {
  expect(describeSlice(4)).toBe('VP-98 slice 4 removes it');
  expect(describeSlice('as touched')).toBe('no slice owns it, it goes as its files are touched');
});

test('sliceLabel_WithSliceOrAsTouched_ShouldNameIt', () => {
  expect(sliceLabel(6)).toBe('slice 6');
  expect(sliceLabel('as touched')).toBe('as touched');
});

test('knownCrossFileRepeats_WithEveryEntry_ShouldNotBeAMappedClass', () => {
  const mapped = Object.keys(KNOWN_CROSS_FILE_REPEATS).filter((token) => ownerOf(token) !== undefined);
  expect(mapped).toEqual([]);
});

// WHY: a class mapped to a component that does not emit it would send people to a component that
// cannot render what they were writing, so every owner is read for each class.
describe('componentClassOwners', () => {
  const root = resolve(import.meta.dir, '..');

  // WHY: the markup extractor is added because a `class:name` directive is not a string.
  const emittedWords = (source: string): Set<string> => {
    const code = source
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/(^|[^:\w'"`])\/\/[^\n]*/g, '$1');
    const words = repeatTokens(source);
    for (const lit of code.matchAll(/(["'`])((?:\\.|(?!\1)[^\\\n])*)\1/g)) {
      for (const w of lit[2].matchAll(/[A-Za-z][\w-]*/g)) words.add(w[0]);
    }
    return words;
  };

  test('componentClassOwners_WithEveryOwner_ShouldExistAndEmitEveryClassListedAgainstIt', () => {
    for (const owner of COMPONENT_CLASS_OWNERS) {
      expect(owner.path.startsWith('src/lib/components/'), owner.component).toBe(true);
      expect(owner.path.endsWith(`/${owner.component}.svelte`), owner.component).toBe(true);
      for (const part of owner.files ?? []) {
        expect(part.startsWith('src/lib/components/') && part.endsWith('.svelte'), part).toBe(true);
        expect(() => readFileSync(resolve(root, part), 'utf8')).not.toThrow();
      }
      const words = emittedWords(readFileSync(resolve(root, owner.path), 'utf8'));
      const missing = owner.classes.filter((c) => !words.has(c));
      expect(missing, owner.component).toEqual([]);
      for (const family of owner.families ?? []) {
        expect([...words].some((w) => w === family || w.startsWith(`${family}--`) || w.startsWith(`${family}__`)), family).toBe(true);
      }
    }
  });

  test('componentClassOwners_WithEveryClassAndFamily_ShouldBeClaimedByOneComponent', () => {
    const claimedBy = (token: string) =>
      COMPONENT_CLASS_OWNERS.filter((o) => ownerOf(token, [o]) !== undefined).map((o) => o.component);
    for (const o of COMPONENT_CLASS_OWNERS) {
      for (const c of o.classes) expect(claimedBy(c)).toEqual([o.component]);
      for (const f of o.families ?? []) {
        expect(claimedBy(f)).toEqual([o.component]);
        expect(claimedBy(`${f}--modifier`)).toEqual([o.component]);
        expect(claimedBy(`${f}__element`)).toEqual([o.component]);
      }
    }
  });

  test('componentClassOwners_WithClassBadgeDoesNotEmit_ShouldBeCaughtByTheIntegrityCheck', () => {
    const words = emittedWords(readFileSync(resolve(root, 'src/lib/components/elements/Badge.svelte'), 'utf8'));
    expect(words.has('panel-chip')).toBe(true);
    expect(words.has('panel-chip-danger')).toBe(true);
    expect(words.has('badge')).toBe(false);
    expect(words.has('md-count')).toBe(false);
    expect(words.has('panel-chip-nope')).toBe(false);
  });
});
