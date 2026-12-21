/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import type { FacetView } from '$lib/reactiveQueryHandlers/listNarrowing';
import { choicesOnBar, foldLabel, offeredFacets, withWrap, wrapsOntoTwoLines } from './filterBar';

const facet = (key: string, value: string | null, offered = true): FacetView => ({
  key,
  placeholder: `All ${key}`,
  value,
  items: [],
  offered,
});

describe('foldLabel', () => {
  test('foldLabel_WithNothingChosen_ShouldSayFilters', () => {
    expect(foldLabel([facet('status', null), facet('office', null)])).toBe('Filters');
  });

  test('foldLabel_WithTwoChosen_ShouldCountThem', () => {
    expect(foldLabel([facet('status', 'OPEN'), facet('office', 'Thailand'), facet('lane', null)])).toBe('Filters · 2');
  });

  test('foldLabel_WithADayRangeSet_ShouldCountItAsOneChoice', () => {
    const days = { label: 'Created', ahead: false, from: '2026-12-01', to: '', reversed: false };
    expect(foldLabel([facet('status', 'OPEN')], days)).toBe('Filters · 2');
  });

  test('foldLabel_WithATickChecked_ShouldCountItAsOneChoice', () => {
    const tick = { key: 'mine', label: 'Mine', mark: null, count: 3, checked: true };
    expect(foldLabel([facet('status', null)], null, [tick, { ...tick, key: 'late', checked: false }])).toBe('Filters · 1');
  });
});

describe('offeredFacets', () => {
  test('offeredFacets_WithOneNotOffered_ShouldLeaveItOut', () => {
    expect(offeredFacets([facet('status', null), facet('office', null, false)]).map((f) => f.key)).toEqual(['status']);
  });
});

describe('wrapsOntoTwoLines', () => {
  test('wrapsOntoTwoLines_WithShortTextCentredBesideControls_ShouldBeOneLine', () => {
    expect(wrapsOntoTwoLines([{ top: 0, bottom: 30 }, { top: 6, bottom: 24 }, { top: 0, bottom: 30 }])).toBe(false);
  });

  test('wrapsOntoTwoLines_WithABoxBelowTheOthers_ShouldBeTwoLines', () => {
    expect(wrapsOntoTwoLines([{ top: 0, bottom: 30 }, { top: 34, bottom: 64 }])).toBe(true);
  });

  test('wrapsOntoTwoLines_WithAHiddenBox_ShouldIgnoreIt', () => {
    expect(wrapsOntoTwoLines([{ top: 0, bottom: 30 }, { top: 80, bottom: 80 }])).toBe(false);
  });
});

describe('choicesOnBar', () => {
  test('choicesOnBar_WithNoWrapSeen_ShouldShowEveryChoice', () => {
    expect(choicesOnBar({ key: '', at: [] }, 'a', 8, 1153)).toBe(8);
  });

  test('choicesOnBar_WhenEveryChoiceWrappedAtThisWidth_ShouldFoldOneAndTryAgain', () => {
    const seen = withWrap({ key: '', at: [] }, 'a', 8, 1153);
    expect(choicesOnBar(seen, 'a', 8, 1153)).toBe(7);
    expect(choicesOnBar(withWrap(seen, 'a', 7, 1153), 'a', 8, 1153)).toBe(6);
  });

  test('choicesOnBar_WhenWiderThanTheWidthItWrappedAt_ShouldShowThemAgain', () => {
    const seen = withWrap(withWrap({ key: '', at: [] }, 'a', 8, 1153), 'a', 7, 1153);
    expect(choicesOnBar(seen, 'a', 8, 1300)).toBe(8);
  });

  test('choicesOnBar_WhenTheBarHasChanged_ShouldMeasureAfresh', () => {
    expect(choicesOnBar(withWrap({ key: '', at: [] }, 'a', 8, 1153), 'b', 8, 900)).toBe(8);
  });
});
