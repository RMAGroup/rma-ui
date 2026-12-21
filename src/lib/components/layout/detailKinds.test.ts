/// <reference types="bun" />
import { afterEach, describe, expect, test } from 'bun:test';
import { configureRmaUiForTests } from '$lib/testing/rmaUiForTests';
import { detailKindInfo } from './detailKinds';

describe('detailKindInfo', () => {
  afterEach(() => configureRmaUiForTests());

  test('detailKindInfo_WithAConfiguredKind_ShouldGiveItsLabelAndIcon', () => {
    configureRmaUiForTests({ detailKinds: { shipment: { label: 'Shipment', icon: 'file-text' } } });
    expect(detailKindInfo('shipment')).toEqual({ label: 'Shipment', icon: 'file-text' });
  });

  test('detailKindInfo_WithoutAConfiguredKind_ShouldShowTheKey', () => {
    expect(detailKindInfo('nothing-here')).toEqual({ label: 'nothing-here', icon: 'file' });
  });
});
