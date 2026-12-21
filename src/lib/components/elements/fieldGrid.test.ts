/// <reference types="bun" />
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Snippet } from 'svelte';
import { configureRmaUiForTests } from '$lib/testing/rmaUiForTests';
import type { FieldLinkTarget, FieldPair } from './fieldGrid';
import { pairCopyText } from './fieldGrid';

const snippet = (() => {}) as unknown as Snippet;
// WHY: the package has no routes, so the link target is a fixture.
const recordLink = { path: '/shipments/:id', params: { id: '1' } } as unknown as FieldLinkTarget;

describe('pairCopyText', () => {
  beforeAll(() => configureRmaUiForTests({ display: { copyOnClick: true } }));
  afterAll(() => configureRmaUiForTests());

  test('pairCopyText_WithGridCopyLeftOut_ShouldCopyEveryPlainValue', () => {
    expect(pairCopyText({ label: 'Code', value: '014', copy: '014' })).toBe('014');
    expect(pairCopyText({ label: 'Office', value: 'Thailand' })).toBe('Thailand');
    expect(pairCopyText({ label: 'Code', value: '014', copy: '' })).toBe('014');
  });

  test('pairCopyText_WithCopyDifferentFromValue_ShouldCopyTheCopyText', () => {
    expect(pairCopyText({ label: 'Phone', value: '091-119-8306', copy: '0911198306' })).toBe('0911198306');
  });

  test('pairCopyText_WithGridCopyTrue_ShouldCopyEveryPlainStringButNeverASnippetOrLink', () => {
    expect(pairCopyText({ label: 'Name', value: 'SCB' }, true)).toBe('SCB');
    expect(pairCopyText({ label: 'Name', value: null }, true)).toBeUndefined();
    expect(pairCopyText({ label: 'Name', value: '' }, true)).toBeUndefined();
    expect(pairCopyText({ label: 'Status', valueSnippet: snippet }, true)).toBeUndefined();
    expect(pairCopyText({ label: 'Site', externalHref: 'example.com' }, true)).toBeUndefined();
    expect(pairCopyText({ label: 'Shipment', linkTo: recordLink, linkText: 'Siam' }, true)).toBeUndefined();
  });

  test('pairCopyText_WithExplicitCopyOnASnippet_ShouldCopyIt', () => {
    expect(pairCopyText({ label: 'Status', valueSnippet: snippet, copy: 'Migrated' })).toBe('Migrated');
  });

  test('pairCopyText_WithAWebsiteLink_ShouldOpenItAndNeverCopy', () => {
    expect(pairCopyText({ label: 'Site', externalHref: 'example.com', copy: 'example.com' })).toBeUndefined();
  });

  test('pairCopyText_WithRecordLink_ShouldNeverCopyEvenWithACopyString', () => {
    const link: FieldPair = { label: 'Shipment', linkTo: recordLink, linkText: 'Siam', copy: 'Siam' };
    expect(pairCopyText(link)).toBeUndefined();
    expect(pairCopyText(link, true)).toBeUndefined();
  });

  test('pairCopyText_WithGridCopyFalse_ShouldCopyNothingWhateverAPairCarries', () => {
    expect(pairCopyText({ label: 'Code', value: '014', copy: '014' }, false)).toBeUndefined();
    expect(pairCopyText({ label: 'Status', valueSnippet: snippet, copy: 'x' }, false)).toBeUndefined();
    expect(pairCopyText({ label: 'Name', value: 'SCB' }, false)).toBeUndefined();
  });
});

describe('pairCopyText', () => {
  beforeAll(() => configureRmaUiForTests({ display: { copyOnClick: false } }));

  test('pairCopyText_WithCopyIconAndGridCopyLeftOut_ShouldCopyOnlyAnExplicitCopy', () => {
    expect(pairCopyText({ label: 'Code', value: '014', copy: '014' })).toBe('014');
    expect(pairCopyText({ label: 'Code', value: '014' })).toBeUndefined();
    expect(pairCopyText({ label: 'Code', value: '014', copy: '' })).toBeUndefined();
  });

  test('pairCopyText_WithCopyIconAndGridCopyTrue_ShouldCopyEveryPlainStringButNeverASnippetOrLink', () => {
    expect(pairCopyText({ label: 'Name', value: 'SCB' }, true)).toBe('SCB');
    expect(pairCopyText({ label: 'Name', value: null }, true)).toBeUndefined();
    expect(pairCopyText({ label: 'Status', valueSnippet: snippet }, true)).toBeUndefined();
    expect(pairCopyText({ label: 'Site', externalHref: 'example.com' }, true)).toBeUndefined();
    expect(pairCopyText({ label: 'Shipment', linkTo: recordLink, linkText: 'Siam' }, true)).toBeUndefined();
  });

  test('pairCopyText_WithCopyIconAndExplicitCopyOnASnippetOrWebsiteLink_ShouldCopyIt', () => {
    expect(pairCopyText({ label: 'Status', valueSnippet: snippet, copy: 'Migrated' })).toBe('Migrated');
    expect(pairCopyText({ label: 'Site', externalHref: 'example.com', copy: 'example.com' })).toBe('example.com');
  });

  test('pairCopyText_WithCopyIconAndRecordLink_ShouldNeverCopyEvenWithACopyString', () => {
    const link: FieldPair = { label: 'Shipment', linkTo: recordLink, linkText: 'Siam', copy: 'Siam' };
    expect(pairCopyText(link)).toBeUndefined();
    expect(pairCopyText(link, true)).toBeUndefined();
  });

  test('pairCopyText_WithCopyIconAndGridCopyFalse_ShouldCopyNothingWhateverAPairCarries', () => {
    expect(pairCopyText({ label: 'Code', value: '014', copy: '014' }, false)).toBeUndefined();
    expect(pairCopyText({ label: 'Name', value: 'SCB' }, false)).toBeUndefined();
  });
});
