// WHY: one message at a time, a newer one replacing the older, and never anything the person must
// act on: an error shows where the screen shows errors. No ARIA, by the app's standing rule.

export const TOAST_MS = 6000;

class Toast {
  message = $state('');
  private timer: ReturnType<typeof setTimeout> | null = null;

  show = (text: string): void => {
    this.clearTimer();
    this.message = text;
    if (typeof setTimeout === 'undefined') return;
    this.timer = setTimeout(this.dismiss, TOAST_MS);
  };

  dismiss = (): void => {
    this.clearTimer();
    this.message = '';
  };

  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
}

export const toast = new Toast();
