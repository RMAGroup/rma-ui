// WHY: applied at render boundaries only; raw numbers stay raw in handlers and state, so sorting,
// calculation and chart inputs are unaffected.

const grouped = new Intl.NumberFormat('en-US');

const fixed = new Map<number, Intl.NumberFormat>();

export function formatNumber(n: number | null | undefined, decimals?: number): string {
  if (n == null) return '';
  if (decimals === undefined) return grouped.format(n);
  let format = fixed.get(decimals);
  if (!format) {
    format = new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    fixed.set(decimals, format);
  }
  return format.format(n);
}
