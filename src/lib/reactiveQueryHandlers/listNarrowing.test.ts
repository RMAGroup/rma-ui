/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import {
  ListNarrowing,
  LIST_ROW_CAP,
  type NarrowingConfig,
} from './listNarrowing.svelte';
import { countFigure, countLabel, downloadLabel, normalizeText } from './listNarrowing';

interface Row {
  id: number;
  name: string;
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED';
  by: string;
  removed: boolean;
  docs: number;
}

const people = ['Requester A', 'Requester B', 'Requester C'];

function makeRows(n: number): Row[] {
  return Array.from({ length: n }, (_, i) => ({
    id: i,
    name: i % 2 === 0 ? `Siam Trading ${i}` : `Lanna Foods ${i}`,
    status: (['DRAFT', 'SUBMITTED', 'APPROVED'] as const)[i % 3],
    by: people[i % 3 === 2 ? 1 : i % 2],
    removed: i % 10 === 9,
    docs: i % 5 === 0 ? 0 : 2,
  }));
}

const CONFIG: NarrowingConfig<Row> = {
  searchText: (r) => `${r.name} ${r.by}`,
  stages: {
    items: [
      { key: 'DRAFT', label: 'Draft', mark: 'draft', matches: (r) => !r.removed && r.status === 'DRAFT' },
      { key: 'SUBMITTED', label: 'Pending', mark: 'pending', matches: (r) => !r.removed && r.status === 'SUBMITTED' },
      { key: 'APPROVED', label: 'Approved', mark: 'done', matches: (r) => !r.removed && r.status === 'APPROVED' },
      { key: 'REMOVED', label: 'Removed', mark: 'off', matches: (r) => r.removed },
    ],
    allMatches: (r) => !r.removed,
  },
  ticks: [{ key: 'missing', label: 'Missing Docs', mark: 'flag', matches: (r) => !r.removed && r.docs === 0 }],
  facets: [
    { key: 'by', singular: 'requester', plural: 'requesters', optionsOf: (r) => [{ value: r.by, label: r.by }] },
  ],
};

const noun = { one: 'Vendor Request', many: 'Vendor Requests' };

function list(rows: Row[], config: NarrowingConfig<Row> = CONFIG) {
  const holder = { rows };
  const n = new ListNarrowing<Row>(() => holder.rows, config, noun);
  return { n, holder };
}

const stageCount = (n: ListNarrowing<Row>, key: string) => n.stageOptions.find((o) => o.value === key)?.count;

test('countLabel_WithFullFilteredAndOverCapCounts_ShouldReadPlainOfAndCappedFormsWithTheNoun', () => {
  expect(countLabel(countFigure(63, 63), noun)).toBe('63 Vendor Requests');
  expect(countLabel(countFigure(12, 63), noun)).toBe('12 of 63 Vendor Requests');
  expect(countLabel(countFigure(3894, 3894), noun)).toBe('500 of 3,894 Vendor Requests');
});

test('countLabel_WithASingleRow_ShouldBeSingularOnlyInThePlainForm', () => {
  expect(countLabel(countFigure(1, 1), noun)).toBe('1 Vendor Request');
  expect(countLabel(countFigure(1, 63), noun)).toBe('1 of 63 Vendor Requests');
  expect(countLabel(countFigure(0, 63), noun)).toBe('0 of 63 Vendor Requests');
});

test('downloadLabel_WhenTheFileHoldsMoreThanTheTableDraws_ShouldSayAll', () => {
  expect(downloadLabel(500)).toBe('Download');
  expect(downloadLabel(3894)).toBe('Download all 3,894');
});

describe('ListNarrowing', () => {
  test('ListNarrowing_WithNothingNarrowed_ShouldCountTheWholeWindowAndAllTheSame', () => {
    const { n } = list(makeRows(100));
    // WHY: 10 of the 100 are Removed, which All leaves out.
    expect(n.base).toBe(90);
    expect(n.matching).toHaveLength(90);
    expect(n.countText).toBe('90 Vendor Requests');
    expect(stageCount(n, 'all')).toBe(90);
  });

  test('ListNarrowing_WhenTyping_ShouldNarrowTheCountStageCountsAndTickCountsTogether', () => {
    const { n } = list(makeRows(100));
    const before = n.matching.length;
    n.text = 'siam';
    expect(n.matching.length).toBeLessThan(before);
    expect(n.matching.every((r) => r.name.startsWith('Siam'))).toBe(true);
    expect(n.countText).toBe(`${n.matching.length} of 90 Vendor Requests`);
    // WHY: All is the sum of the stages; Removed is outside All.
    const sum = ['DRAFT', 'SUBMITTED', 'APPROVED'].reduce((acc, k) => acc + (stageCount(n, k) ?? 0), 0);
    expect(sum).toBe(stageCount(n, 'all'));
    expect(stageCount(n, 'all')).toBe(n.matching.length);
    const missing = n.tickCounts.find((t) => t.key === 'missing')!;
    expect(missing.count).toBe(n.matching.filter((r) => r.docs === 0).length);
  });

  test('ListNarrowing_WhenAStageIsPressed_ShouldNarrowTheCountAndKeepTheOtherStageCounts', () => {
    const { n } = list(makeRows(100));
    const draft = stageCount(n, 'DRAFT')!;
    const pending = stageCount(n, 'SUBMITTED')!;
    n.setStage('SUBMITTED');
    expect(n.matching).toHaveLength(pending);
    expect(n.countText).toBe(`${pending} of 90 Vendor Requests`);
    expect(stageCount(n, 'DRAFT')).toBe(draft);
    expect(n.tickCounts[0].count).toBe(n.matching.filter((r) => r.docs === 0).length);
  });

  test('ListNarrowing_WhenAllIsPressed_ShouldClearTheStage', () => {
    const { n } = list(makeRows(100));
    n.setStage('DRAFT');
    expect(n.pressedStage).toBe('DRAFT');
    n.setStage('all');
    expect(n.pressedStage).toBe('all');
    expect(n.matching).toHaveLength(90);
  });

  test('ListNarrowing_WhenAFlagIsTicked_ShouldNarrowTheRestButNotItsOwnCount', () => {
    const { n } = list(makeRows(100));
    const total = n.tickCounts[0].count;
    n.setTick('missing', true);
    expect(n.matching).toHaveLength(total);
    expect(n.tickCounts[0].count).toBe(total);
    expect(n.tickCounts[0].checked).toBe(true);
    const sum = ['DRAFT', 'SUBMITTED', 'APPROVED'].reduce((acc, k) => acc + (stageCount(n, k) ?? 0), 0);
    expect(sum).toBe(total);
  });

  test('ListNarrowing_WithARemovedStage_ShouldCountItAsItsOwnStageOutsideAll', () => {
    const { n } = list(makeRows(100));
    expect(stageCount(n, 'REMOVED')).toBe(10);
    n.setStage('REMOVED');
    expect(n.matching).toHaveLength(10);
    expect(n.matching.every((r) => r.removed)).toBe(true);
  });

  test('ListNarrowing_WhenAStageHasNoRows_ShouldShowZeroAndRest', () => {
    const { n } = list(makeRows(100));
    n.text = 'nothing like this';
    expect(stageCount(n, 'DRAFT')).toBe(0);
    expect(n.stageOptions.every((o) => o.count === 0)).toBe(true);
    expect(n.emptyMessage).toBe('No Vendor Requests match "nothing like this"');
  });

  test('ListNarrowing_WithMixedCaseAndSurroundingSpaces_ShouldIgnoreThemInTheBox', () => {
    expect(normalizeText('  SiAm ')).toBe('siam');
    const { n } = list(makeRows(20));
    n.text = '  LANNA ';
    expect(n.matching.length).toBeGreaterThan(0);
    expect(n.matching.every((r) => r.name.startsWith('Lanna'))).toBe(true);
  });
});

describe('ListNarrowing', () => {
  test('ListNarrowing_WhenTypingPressingOrTicking_ShouldKeepTheFigureReserveAtBaseOfBase', () => {
    const { n } = list(makeRows(100));
    expect(n.figureReserve).toBe('90 of 90');
    n.text = 'siam';
    n.setStage('DRAFT');
    n.setTick('missing', true);
    expect(n.figureReserve).toBe('90 of 90');
    expect(n.figureReserve.length).toBeGreaterThanOrEqual(n.figureText.length);
  });

  test('ListNarrowing_WithABigList_ShouldReserveTheGroupedTotalCoveringTheCappedFigure', () => {
    const { n } = list(makeRows(3894));
    expect(n.figureReserve).toBe('3,505 of 3,505');
    expect(n.figureReserve.length).toBeGreaterThanOrEqual(n.figureText.length);
  });

  test('ListNarrowing_WithAServerCappedList_ShouldReserveTheFigureForTheServerTotal', () => {
    const { n } = list(makeRows(500), { facets: CONFIG.facets });
    n.setServerTotals(17397, true);
    expect(n.figureReserve).toBe('17,397 of 17,397');
    expect(n.figureText).toBe('500 of 17,397');
  });
});

describe('ListNarrowing', () => {
  test('ListNarrowing_WhenTypingWithAServerTotalCountedOnlyAtRest_ShouldCountHeldRowsAndKeepTheFigureWidth', () => {
    const { n } = list(makeRows(50), { searchText: CONFIG.searchText });
    n.setServerTotals(3894, false, true);
    expect(n.figureText).toBe('50 of 3,894');
    n.text = 'siam';
    expect(n.figureText).toBe(`${n.matching.length} of 50`);
    expect(n.figureReserve).toBe('3,894 of 3,894');
    n.text = '';
    expect(n.figureText).toBe('50 of 3,894');
  });

  test('ListNarrowing_WhenTypingWithoutTheAtRestFlag_ShouldKeepTheServerTotalAsTheDenominator', () => {
    const { n } = list(makeRows(50), { searchText: CONFIG.searchText });
    n.setServerTotals(3894, false);
    n.text = 'siam';
    expect(n.figureText).toBe(`${n.matching.length} of 3,894`);
  });
});

describe('ListNarrowing', () => {
  test('ListNarrowing_WhenTypingPressingOrTicking_ShouldMakeDropdownOptionsAndCountsFollow', () => {
    const { n } = list(makeRows(100));
    const view = () => n.facetViews.find((f) => f.key === 'by')!;
    expect(view().placeholder).toBe('All 2 requesters');
    expect(view().items.map((i) => i.label)).toEqual(
      expect.arrayContaining([expect.stringMatching(/^Requester [AB] \(\d+\)$/)]),
    );
    const before = view().items.reduce((acc, i) => acc + i.count, 0);
    n.setStage('DRAFT');
    expect(view().items.reduce((acc, i) => acc + i.count, 0)).toBeLessThan(before);
    expect(view().items.reduce((acc, i) => acc + i.count, 0)).toBe(n.matching.length);
  });

  test('ListNarrowing_WhenADropdownValueIsChosen_ShouldNotShrinkItsOwnOptions', () => {
    const { n } = list(makeRows(100));
    const view = () => n.facetViews.find((f) => f.key === 'by')!;
    const options = view().items.map((i) => i.label);
    n.setFacet('by', 'Requester A');
    expect(view().items.map((i) => i.label)).toEqual(options);
    expect(n.matching.every((r) => r.by === 'Requester A')).toBe(true);
  });

  test('ListNarrowing_WithADropdownOfASingleValue_ShouldHideTheDropdown', () => {
    const rows = makeRows(30).map((r) => ({ ...r, by: 'Requester A' }));
    const { n } = list(rows);
    expect(n.facetViews).toHaveLength(0);
  });

  test('ListNarrowing_WithAnAlwaysOfferedDropdownOfASingleValue_ShouldKeepTheDropdown', () => {
    const rows = makeRows(30).map((r) => ({ ...r, by: 'Requester A' }));
    const { n } = list(rows, { facets: [{ ...CONFIG.facets![0], alwaysOffered: true }] });
    expect(n.facetViews.map((f) => f.key)).toEqual(['by']);
    expect(n.facetViews[0].items).toHaveLength(1);
  });

  test('ListNarrowing_WhenAChosenDropdownIsLeftWithOneValue_ShouldKeepTheDropdownSoItCanBeUndone', () => {
    const { n } = list(makeRows(30));
    n.setFacet('by', 'Requester A');
    n.text = 'siam';
    expect(n.facetViews.some((f) => f.key === 'by')).toBe(true);
  });

  test('ListNarrowing_WhenNothingMatchesAChosenDropdownValue_ShouldListItAtZero', () => {
    const { n } = list(makeRows(30));
    n.setFacet('by', 'Requester C');
    const item = n.facetViews[0].items.find((i) => i.label.startsWith('Requester C'));
    expect(item?.label).toBe('Requester C (0)');
  });

  test('ListNarrowing_WhenTyping_ShouldDecideWhetherADropdownIsDrawnFromTheLoadedRowsOnly', () => {
    const { n } = list(makeRows(30));
    expect(n.facetViews.map((f) => f.key)).toEqual(['by']);
    n.text = 'lanna';
    expect(n.facetViews.map((f) => f.key)).toEqual(['by']);
    n.text = 'zzz nothing matches';
    expect(n.facetViews.map((f) => f.key)).toEqual(['by']);
    n.text = '';
    expect(n.facetViews.map((f) => f.key)).toEqual(['by']);
  });

  test('ListNarrowing_WhenAStageIsPressed_ShouldKeepTheDropdownWithItsCountsFollowing', () => {
    const { n } = list(makeRows(30));
    n.setStage('REMOVED');
    expect(n.facetViews.map((f) => f.key)).toEqual(['by']);
    expect(n.facetViews[0].items.reduce((acc, i) => acc + i.count, 0)).toBe(n.matching.length);
  });

  test('ListNarrowing_WhenADropdownValueCountDropsToZero_ShouldKeepItListedRestingAndSelectable', () => {
    const { n } = list(makeRows(30));
    const view = () => n.facetViews[0];
    expect(view().items.map((i) => i.resting)).toEqual([false, false]);
    // WHY: the odd rows ("Lanna", 12 once Removed is out) all have Requester B, so A drops to 0.
    n.text = 'lanna';
    expect(view().items.map((i) => [i.label.replace(/ \(\d+\)$/, ''), i.count, i.resting])).toEqual([
      ['Requester B', 12, false],
      ['Requester A', 0, true],
    ]);
    n.setFacet('by', 'Requester A');
    expect(n.matching).toHaveLength(0);
    expect(view().items.map((i) => i.label)).toEqual(['Requester B (12)', 'Requester A (0)']);
  });

  test('ListNarrowing_WhenTheNarrowedCountChanges_ShouldMakeTheAllLabelFollowSingularAtOne', () => {
    const { n } = list(makeRows(30));
    expect(n.facetViews[0].placeholder).toBe('All 2 requesters');
    n.text = 'lanna';
    expect(n.facetViews[0].placeholder).toBe('All 1 requester');
    n.text = 'zzz nothing matches';
    expect(n.facetViews[0].placeholder).toBe('No requesters');
  });

  test('ListNarrowing_WithLoadedRowsHoldingOneValue_ShouldDrawNoDropdownTypingOrNot', () => {
    const rows = makeRows(30).map((r) => ({ ...r, by: 'Requester A' }));
    const { n } = list(rows);
    expect(n.facetViews).toHaveLength(0);
    n.text = 'siam';
    expect(n.facetViews).toHaveLength(0);
  });

  test('ListNarrowing_WhenDropdownsAreHiddenForAServerCap_ShouldDrawNoneHoweverItIsTyped', () => {
    const { n } = list(makeRows(30));
    n.facetsHidden = true;
    expect(n.facetViews).toHaveLength(0);
    n.text = 'lanna';
    expect(n.facetViews).toHaveLength(0);
  });

  test('ListNarrowing_WithThreeDropdownValues_ShouldReadAll3RequestersNeverDashAll', () => {
    const rows = makeRows(30).map((r, i) => ({ ...r, by: people[i % 3] }));
    const { n } = list(rows);
    const placeholder = n.facetViews[0].placeholder;
    expect(placeholder).toBe('All 3 requesters');
    expect(placeholder).not.toContain('--');
  });

  test('ListNarrowing_WhenDropdownsAreHidden_ShouldOfferNothingAndNarrowNothing', () => {
    const { n } = list(makeRows(30));
    n.setFacet('by', 'Requester A');
    const narrowed = n.matching.length;
    n.facetsHidden = true;
    expect(n.facetViews).toHaveLength(0);
    expect(n.matching.length).toBeGreaterThan(narrowed);
  });

  test('ListNarrowing_WithCumulativeDropdownOptions_ShouldLetARowFallUnderSeveralValues', () => {
    const aged = {
      ...CONFIG,
      facets: [
        {
          key: 'age',
          singular: 'age',
          plural: 'ages',
          allLabel: 'Any age',
          order: 'given' as const,
          optionsOf: (r: Row) =>
            [
              { value: '6m', label: '6+ months', over: 6 },
              { value: '1y', label: '1+ year', over: 12 },
            ]
              .filter((o) => r.id >= o.over)
              .map(({ value, label }) => ({ value, label })),
        },
      ],
    };
    const { n } = list(makeRows(20), aged);
    const view = n.facetViews[0];
    // WHY: rows 9 and 19 are Removed, which All leaves out: 6..19 gives 12 and 12..19 gives 7.
    expect(view.items.map((i) => i.label)).toEqual(['6+ months (12)', '1+ year (7)']);
    expect(view.placeholder).toBe('Any age');
    n.setFacet('age', '1y');
    expect(n.matching.every((r) => r.id >= 12)).toBe(true);
  });

  test('ListNarrowing_WhenAChosenOptionMatchesNothing_ShouldKeepItsRealLabelNotItsInternalCode', () => {
    const labelled = (labelFor?: (v: string) => string | undefined): NarrowingConfig<Row> => ({
      ...CONFIG,
      facets: [
        {
          key: 'age',
          singular: 'age',
          plural: 'ages',
          labelFor,
          // WHY: the value (OVER_1Y) differs from the label (1+ year), so a shown code would be caught.
          optionsOf: (r: Row) => (r.id >= 12 ? [{ value: 'OVER_1Y', label: '1+ year' }] : []),
        },
      ],
    });
    const { n, holder } = list(makeRows(20), labelled());
    n.setFacet('age', 'OVER_1Y');
    n.text = 'zzz';
    expect(n.facetViews[0].items.map((i) => i.label)).toEqual(['1+ year (0)']);
    const withFallback = list(makeRows(5), labelled((v) => (v === 'OVER_1Y' ? '1+ year' : undefined)));
    withFallback.n.setFacet('age', 'OVER_1Y');
    expect(withFallback.n.facetViews[0].items.map((i) => i.label)).toEqual(['1+ year (0)']);
    holder.rows = [];
    const bare = list(makeRows(5), labelled());
    bare.n.setFacet('age', 'OVER_1Y');
    expect(bare.n.facetViews[0].items.map((i) => i.label)).toEqual(['OVER_1Y (0)']);
  });

});

describe('ListNarrowing', () => {
  const big = makeRows(3894);

  test('ListNarrowing_WithMoreRowsThanTheCap_ShouldCount500OfTheTrueTotalAndKeepEveryMatchingRow', () => {
    const { n } = list(big);
    expect(n.cap).toBe(LIST_ROW_CAP);
    // WHY: 10% of the rows are Removed, leaving 3,505 (= 3894 - 389).
    expect(n.matching.length).toBe(3505);
    expect(n.countText).toBe('500 of 3,505 Vendor Requests');
    expect(n.downloadText).toBe('Download all 3,505');
  });

  test('ListNarrowing_WithMoreRowsThanTheCap_ShouldCountStagesTicksAndDropdownsOverEveryRow', () => {
    const { n } = list(big);
    const stages = ['DRAFT', 'SUBMITTED', 'APPROVED'].reduce((acc, k) => acc + (stageCount(n, k) ?? 0), 0);
    expect(stages).toBe(3505);
    expect(n.tickCounts[0].count).toBe(big.filter((r) => !r.removed && r.docs === 0).length);
    const byTotal = n.facetViews[0].items.reduce((acc, i) => acc + i.count, 0);
    expect(byTotal).toBe(3505);
  });

  test('ListNarrowing_WhenTypingInABigList_ShouldFindARowFarOutsideTheNewest500', () => {
    const { n } = list(big);
    const oldest = big[big.length - 2];
    n.text = oldest.name;
    expect(n.matching.map((r) => r.id)).toContain(oldest.id);
    expect(n.countText).toMatch(/^1 of 3,505 Vendor Request/);
  });

  test('ListNarrowing_WhenDownloadingABigList_ShouldTakeEveryMatchingRowInTheOrderGiven', () => {
    const { n } = list(big);
    n.setStage('DRAFT');
    expect(n.matching.length).toBeGreaterThan(LIST_ROW_CAP);
    expect(n.matching.every((r) => r.status === 'DRAFT' && !r.removed)).toBe(true);
    expect(n.matching.map((r) => r.id)).toEqual([...n.matching.map((r) => r.id)].sort((a, b) => a - b));
    expect(n.downloadText).toBe(`Download all ${n.matching.length.toLocaleString('en-US')}`);
  });

  test('ListNarrowing_WithAListUnderTheCap_ShouldDrawEverythingAndSayPlainDownload', () => {
    const { n } = list(makeRows(60));
    expect(n.downloadText).toBe('Download');
    expect(n.countText).toBe('54 Vendor Requests');
  });
});

describe('ListNarrowing', () => {
  const docs: NarrowingConfig<Row> = { facets: CONFIG.facets };

  test('ListNarrowing_WhenTheServerCapsTheRows_ShouldCountTheServerTotalAndOfferNoDropdowns', () => {
    const { n } = list(makeRows(500), docs);
    n.setServerTotals(1901, true);
    n.facetsHidden = true;
    expect(n.countText).toBe('500 of 1,901 Vendor Requests');
    expect(n.downloadText).toBe('Download all 1,901');
    expect(n.facetViews).toHaveLength(0);
  });

  test('ListNarrowing_WhenTheServerAnswerFits_ShouldCountPlainAndReturnTheDropdownsWithTrueCounts', () => {
    const { n } = list(makeRows(60), docs);
    n.setServerTotals(60, false);
    n.facetsHidden = false;
    expect(n.countText).toBe('60 Vendor Requests');
    expect(n.facetViews).toHaveLength(1);
  });

  test('ListNarrowing_WhenTypingInAServerCappedList_ShouldNarrowNothingLocally', () => {
    const { n } = list(makeRows(60), docs);
    n.setServerTotals(60, false);
    n.text = 'zzz';
    expect(n.matching).toHaveLength(60);
    expect(n.emptyMessage).toBe('No Vendor Requests match "zzz"');
  });
});

describe('ListNarrowing', () => {
  const withOutside: NarrowingConfig<Row> = {
    ...CONFIG,
    stages: {
      ...CONFIG.stages!,
      items: CONFIG.stages!.items.map((s) => (s.key === 'REMOVED' ? { ...s, outsideAll: true } : s)),
    },
  };

  test('ListNarrowing_WhenAStageOutsideAllIsPressed_ShouldCountOnlyItselfWithoutOf', () => {
    const { n } = list(makeRows(100), withOutside);
    expect(n.countText).toBe('90 Vendor Requests');
    n.setStage('REMOVED');
    expect(n.matching).toHaveLength(10);
    expect(n.countText).toBe('10 Vendor Requests');
    n.text = 'lanna';
    expect(n.countText).toBe('10 Vendor Requests');
    n.text = 'siam';
    expect(n.countText).toBe('0 of 10 Vendor Requests');
  });

  test('ListNarrowing_WhenAStageInsideAllIsPressed_ShouldKeepItsOf', () => {
    const { n } = list(makeRows(100), withOutside);
    n.setStage('DRAFT');
    expect(n.countText).toMatch(/^\d+ of 90 Vendor Requests$/);
  });
});

describe('ListNarrowing', () => {
  test('ListNarrowing_WhenATickIsNotAvailableYet_ShouldNotDrawCountOrNarrowByIt', () => {
    const state = { known: false };
    const config: NarrowingConfig<Row> = {
      ...CONFIG,
      ticks: [
        { key: 'mine', label: 'Mine', matches: (r) => r.by === 'Requester A', available: () => state.known },
        ...CONFIG.ticks!,
      ],
    };
    const { n } = list(makeRows(100), config);
    expect(n.tickCounts.map((t) => t.key)).toEqual(['missing']);
    n.setTick('mine', true);
    expect(n.matching).toHaveLength(90);
  });
});

describe('ListNarrowing', () => {
  test('ListNarrowing_WhenCleared_ShouldReturnTheListAsLoaded', () => {
    const { n } = list(makeRows(100));
    n.text = 'siam';
    n.setStage('DRAFT');
    n.setTick('missing', true);
    n.setFacet('by', 'Requester A');
    expect(n.isNarrowed).toBe(true);
    n.clear();
    expect(n.isNarrowed).toBe(false);
    expect(n.matching).toHaveLength(90);
    expect(n.emptyMessage).toBeUndefined();
  });
});
