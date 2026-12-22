/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { isCheckedPath, policyName, ROLE_CODES, scanSource } from './roleGateRules';

describe('scanSource', () => {
  test('scanSource_WithRequiredRolesAnywhere_ShouldFlagIt', () => {
    const v = scanSource('src/lib/x/Foo.svelte', '<Button requiredRoles={[a]} />');
    expect(v).toHaveLength(1);
    expect(v[0].line).toBe(1);
  });

  test('scanSource_WithQuotedRoleCodeOrPolicySpelling_ShouldFlagIt', () => {
    expect(scanSource('src/lib/x/a.ts', "const r = ['REFERENCE_DATA_ADMIN'];")).toHaveLength(1);
    expect(scanSource('src/lib/x/a.ts', 'const r = "FreightTariffAdmin";')).toHaveLength(1);
    expect(scanSource('src/lib/x/a.ts', 'const r = `VENDOR_EDITOR`;')).toHaveLength(1);
  });

  test('scanSource_WithRoleQuotedInAComment_ShouldStillFlagIt', () => {
    expect(scanSource('src/lib/x/a.ts', "// only 'ADMIN' may")).toHaveLength(1);
  });

  test('scanSource_WithOperationNameAndPlainWords_ShouldFindNothing', () => {
    expect(scanSource('src/lib/x/a.svelte', '<Button operationName="closeShipment">Admin area</Button>')).toEqual([]);
  });

  test('scanSource_WithRoleVocabularyOfBothApps_ShouldKnowEveryCode', () => {
    expect(ROLE_CODES).toContain('JOB_COST_VIEWER');
    expect(ROLE_CODES).toContain('VENDOR_AUTHORIZER');
    expect(new Set(ROLE_CODES).size).toBe(ROLE_CODES.length);
  });
});

describe('policyName', () => {
  test('policyName_WithUpperSnakeCode_ShouldReturnPascalCase', () => {
    expect(policyName('TRACK_TRACE_VIEW_ALL')).toBe('TrackTraceViewAll');
  });
});

describe('isCheckedPath', () => {
  test('isCheckedPath_WithSourceUnderSrcLib_ShouldReturnTrue', () => {
    expect(isCheckedPath('src/lib/components/elements/Button.svelte')).toBe(true);
  });
  test('isCheckedPath_WithTestFileOrOutsideSrcLib_ShouldReturnFalse', () => {
    expect(isCheckedPath('src/lib/auth/buttonGate.test.ts')).toBe(false);
    expect(isCheckedPath('scripts/roleGateRules.ts')).toBe(false);
  });
});
