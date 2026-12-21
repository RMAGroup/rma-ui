/// <reference types="bun" />
import { afterEach, describe, expect, jest, test } from 'bun:test';
import { toast, TOAST_MS } from './toast.svelte';

afterEach(() => toast.dismiss());

describe('toast', () => {
  test('toast_WhenShownThenDismissed_ShouldShowThenClearTheMessage', () => {
    toast.show('Submitted.');
    expect(toast.message).toBe('Submitted.');
    toast.dismiss();
    expect(toast.message).toBe('');
  });

  test('toast_WithNewerMessage_ShouldReplaceTheOlderOne', () => {
    toast.show('One');
    toast.show('Two');
    expect(toast.message).toBe('Two');
  });

  test('toast_WhenTimeoutPasses_ShouldGoAwayOnItsOwn', () => {
    jest.useFakeTimers();
    try {
      toast.show('Soon gone');
      jest.advanceTimersByTime(TOAST_MS - 1);
      expect(toast.message).toBe('Soon gone');
      jest.advanceTimersByTime(1);
      expect(toast.message).toBe('');
    } finally {
      jest.useRealTimers();
    }
  });
});
