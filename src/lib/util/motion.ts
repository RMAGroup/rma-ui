// MUST-MATCH(tokens.css): the :root duration tokens are the one source of motion timing.
// CONTRACT(Browser): a CSS media query cannot stop a JS transition, and an outro waits out its JS
// duration, so a JS transition reads the token's value here, or 0 under reduced motion.

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function readDurationToken(token: string, fallbackMs: number): number {
  if (typeof document === 'undefined') return fallbackMs;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const match = /^(-?\d*\.?\d+)(ms|s)$/.exec(raw);
  if (!match) return fallbackMs;
  const value = Number(match[1]);
  return match[2] === 's' ? value * 1000 : value;
}

export function motionDuration(token: string, fallbackMs: number): number {
  return prefersReducedMotion() ? 0 : readDurationToken(token, fallbackMs);
}

/** WHY: the panel and its backdrop share one duration, so they finish together. */
export function slideDuration(): number {
  return motionDuration('--duration-slide', 300);
}

export function scrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? 'auto' : 'smooth';
}
