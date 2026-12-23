import { describe, expect, test } from 'bun:test';
import { isLinkToSection, sectionOfHash, tabOf } from './recordTabs';

const TABS = ['shipments', 'documents', 'notes'] as const;

describe('tabOf', () => {
  test('tabOf_WithATabInTheAddress_ShouldOpenIt', () => {
    expect(tabOf(TABS, 'notes', 'documents')).toBe('notes');
  });

  test('tabOf_WithNoTabInTheAddress_ShouldOpenTheRememberedTab', () => {
    expect(tabOf(TABS, null, 'documents')).toBe('documents');
  });

  test('tabOf_WhenTheRememberedTabIsNotOffered_ShouldOpenTheFirstTab', () => {
    expect(tabOf(TABS, 'overview', 'money')).toBe('shipments');
  });
});

describe('sectionOfHash', () => {
  test('sectionOfHash_WithARowAfterTheSection_ShouldReturnTheSection', () => {
    expect(sectionOfHash('#jobs/job-12')).toBe('jobs');
  });

  test('sectionOfHash_WithNoHash_ShouldReturnNull', () => {
    expect(sectionOfHash('')).toBeNull();
  });

  test('sectionOfHash_WithAStrayPercent_ShouldReturnNullAndNotThrow', () => {
    expect(sectionOfHash('#%')).toBeNull();
    expect(sectionOfHash('#jobs%E0%A4%A')).toBeNull();
  });
});

test('isLinkToSection_WithALinkToTheOpenSectionOfThisPage_ShouldBeTrue', () => {
  expect(isLinkToSection({ pathname: '/jobs/7', hash: '#documents' }, '/jobs/7', 'documents')).toBe(true);
});

test('isLinkToSection_WithAnotherSectionOrAnotherPage_ShouldBeFalse', () => {
  expect(isLinkToSection({ pathname: '/jobs/7', hash: '#notes' }, '/jobs/7', 'documents')).toBe(false);
  expect(isLinkToSection({ pathname: '/jobs/8', hash: '#documents' }, '/jobs/7', 'documents')).toBe(false);
  expect(isLinkToSection({ pathname: '/jobs/7', hash: '#documents' }, '/jobs/7', null)).toBe(false);
});
