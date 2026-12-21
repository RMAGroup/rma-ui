/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { columnWidths, sheetData, type XlsxSheet } from './xlsxFile';

const sheet: XlsxSheet = {
  columns: [{ header: 'Shipment' }, { header: 'Created', format: 'yyyy-mm-dd hh:mm' }, { header: 'Pieces' }],
  rows: [
    ['2026-5001-TH', new Date('2026-12-01T03:00:00Z'), 1200],
    ['2026-5002-TH', null, 4],
  ],
};

describe('sheetData', () => {
  test('sheetData_WithTypedValues_ShouldWriteDatesAsDatesAndNumbersAsNumbers', () => {
    const [header, first, second] = sheetData(sheet);
    expect(header[0]).toEqual({ value: 'Shipment', fontWeight: 'bold' });
    expect(first[1]).toMatchObject({ type: Date, format: 'yyyy-mm-dd hh:mm' });
    expect(first[2]).toMatchObject({ value: 1200, type: Number });
    expect(second[1]).toBeNull();
  });
});

describe('columnWidths', () => {
  test('columnWidths_WithDateColumn_ShouldFitItsFormatNotItsIsoText', () => {
    expect(columnWidths(sheet)).toEqual([14, 18, 8]);
  });
});
