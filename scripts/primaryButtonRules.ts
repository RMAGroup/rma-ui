// WHY: vp-client's rule, ship-workspace AGENTS.md § Design source: a page or form has one filled button,
// its main action. SubmitChecklist and NewShipmentButton each render one, so they count as one.
const PRIMARY_MARKERS = [/\btype="primary"/g, /<SubmitChecklist\b/g, /<NewShipmentButton\b/g];

export const PRIMARY_LIMIT = 1;

export function primaryCount(source: string): number {
  const markup = source.replace(/<!--[\s\S]*?-->/g, '');
  return PRIMARY_MARKERS.reduce((n, re) => n + (markup.match(re)?.length ?? 0), 0);
}

export function isCheckedPath(rel: string): boolean {
  return rel.startsWith('src/') && rel.endsWith('.svelte');
}
