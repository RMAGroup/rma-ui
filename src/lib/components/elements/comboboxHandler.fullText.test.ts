/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { fullTextOf } from './comboboxHandler.svelte';
import { joinWithDots } from '$lib/util/separators';

describe('fullTextOf', () => {
  const item = { value: 1, code: 'RMA', label: 'RMA Automotive Co., Ltd.', sublabel: 'Sriracha' };

  test('fullTextOf_WithTheCodeShown_ShouldGiveTheCodeTheNameAndTheSublabel', () => {
    expect(fullTextOf(item, true)).toBe(joinWithDots(['RMA', 'RMA Automotive Co., Ltd.', 'Sriracha']));
  });

  test('fullTextOf_WithoutTheCodeShown_ShouldLeaveTheCodeOut', () => {
    expect(fullTextOf(item, false)).toBe(joinWithDots(['RMA Automotive Co., Ltd.', 'Sriracha']));
  });

  test('fullTextOf_WithoutACodeOrSublabel_ShouldGiveTheNameAlone', () => {
    expect(fullTextOf({ value: 1, code: '', label: 'RMA Automotive Co., Ltd.' }, true)).toBe('RMA Automotive Co., Ltd.');
  });
});
