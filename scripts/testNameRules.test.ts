/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { findTestNameProblems, TEST_NAME } from './testNameRules';

const problemsOf = (source: string) => findTestNameProblems(source).map((p) => p.problem);

describe('testNamePattern', () => {
  test('testNamePattern_WithThreeParts_ShouldMatch', () => {
    for (const name of [
      'formatShipmentNumber_WithNullValue_ShouldReturnDash',
      'FilterBar_WhenRowsLoad_ShouldShowTheCount',
      'routeIdOf_WithNonNumericId_ShouldReturnZero',
      'userContext_AfterSignOut_ShouldForgetTheUser',
      'shipmentTitle_WithoutACustomer_ShouldBeTheCode',
      'shipClient_OutsideTheBrowser_ShouldDoNothing',
    ]) {
      expect(TEST_NAME.test(name)).toBe(true);
    }
  });

  test('testNamePattern_WithBrokenShapes_ShouldNotMatch', () => {
    for (const name of [
      'formats a null shipment number as a dash',
      'routeIdOf_ShouldReturnZero',
      'shipmentDetailQueryHandler_RouteIdChanges_ShouldLoad',
      'shipmentsView_WithCancelledJob_AndNoRoute_ShouldMarkTheRowMuted',
      'canPerformOperation_WhenEnforcementIsOff_ShouldAllow()',
      'TEST_NAME_WithThreeParts_ShouldMatch',
      '_WithX_ShouldY',
      'shipmentTitle_GivenACustomer_ShouldBeTheCustomer',
    ]) {
      expect(TEST_NAME.test(name)).toBe(false);
    }
  });
});

describe('findTestNameProblems', () => {
  test('findTestNameProblems_WithConformingTests_ShouldReportNothing', () => {
    const source = `
      test('a_WithB_ShouldC', () => {});
      it("a_WhenB_ShouldC", () => {});
      test.skip(\`a_WithB_ShouldD\`, () => {});
      test.if(true)('a_WithB_ShouldE', () => {});
    `;
    expect(problemsOf(source)).toEqual([]);
  });

  test('findTestNameProblems_WithASentenceName_ShouldReportIt', () => {
    const found = findTestNameProblems(`test('formats a number', () => {});`);
    expect(found).toHaveLength(1);
    expect(found[0].name).toBe('formats a number');
    expect(found[0].line).toBe(1);
  });

  test('findTestNameProblems_WithATestOutsideItsDescribeName_ShouldReportIt', () => {
    const source = `
      describe('formatShipmentNumber', () => {
        test('formatShipmentNumber_WithNull_ShouldReturnDash', () => {});
        test('somethingElse_WithNull_ShouldReturnDash', () => {});
      });
      test('somethingElse_WithNull_ShouldReturnDash', () => {});
    `;
    expect(problemsOf(source)).toEqual([`inside describe('formatShipmentNumber') the name must start with formatShipmentNumber_`]);
  });

  test('findTestNameProblems_WithASentenceDescribe_ShouldReportIt', () => {
    expect(problemsOf(`describe('the shipment list', () => {});`)).toEqual([
      'a describe is named after the thing under test: one identifier',
    ]);
  });

  test('findTestNameProblems_WithEachOnlyAndComputedNames_ShouldReportEach', () => {
    const source = `
      test.each([1, 2])('a_WithB_ShouldC %d', () => {});
      test.only('a_WithB_ShouldC', () => {});
      test(name, () => {});
      test(\`a_With\${x}_ShouldC\`, () => {});
    `;
    const problems = problemsOf(source);
    expect(problems).toHaveLength(4);
    expect(problems[0]).toContain('.each');
    expect(problems[1]).toContain('.only');
    expect(problems[2]).toContain('not a literal');
    expect(problems[3]).toContain('not a literal');
  });

  test('findTestNameProblems_WithTestCallsInsideStringsAndComments_ShouldIgnoreThem', () => {
    const source = `
      // test('not a test', () => {});
      /* it('not a test either') */
      const fixture = "test('quoted, not a test', () => {})";
      const template = \`describe('inside a template')\`;
      const re = /test\\('regex'\\)/;
      expect(x.test('not a call of test')).toBe(true);
    `;
    expect(problemsOf(source)).toEqual([]);
  });
});
