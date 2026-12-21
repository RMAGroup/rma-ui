/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { buttonGate, UNAUTHORIZED_NOTICE } from './buttonGate';

describe('buttonGate', () => {
  test('buttonGate_WhenAllowedOrUngated_ShouldRenderEnabledWithNoNotice', () => {
    expect(buttonGate(true, true)).toEqual({ hidden: false, disabled: false, notice: undefined });
    expect(buttonGate(true, false, 'disable')).toEqual({ hidden: false, disabled: false, notice: undefined });
  });

  test('buttonGate_WhenDeniedWithDefaultBehavior_ShouldHide', () => {
    expect(buttonGate(false, true)).toMatchObject({ hidden: true, disabled: true, notice: UNAUTHORIZED_NOTICE });
  });

  test('buttonGate_WhenDeniedWithDisableBehavior_ShouldRenderDisabledWithThePermissionNotice', () => {
    expect(buttonGate(false, true, 'disable')).toEqual({ hidden: false, disabled: true, notice: UNAUTHORIZED_NOTICE });
  });

  test('buttonGate_WhenCurrentUserStillLoading_ShouldStayClosedWithoutADenialNotice', () => {
    expect(buttonGate(false, false, 'disable')).toEqual({ hidden: false, disabled: true, notice: undefined });
    expect(buttonGate(false, false).hidden).toBe(true);
  });
});
