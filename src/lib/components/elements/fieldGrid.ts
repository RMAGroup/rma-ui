import type { Snippet } from 'svelte';
import type { BadgeVariant } from '$lib/components/elements/Badge.svelte';
import type { AppPath, ResolvedAppPath } from '$lib/rmaUi';
import { copyOnClick } from './copyOnClick';

type RecordPath = Exclude<AppPath, ResolvedAppPath>;

export interface FieldPair {
  label: string;
  /** WHY: hidden words that hold the room a re-asked answer will need, so the row does not grow when it lands. */
  labelSpace?: string;
  value?: string | null;
  valueSnippet?: Snippet;
  copy?: string;
  externalHref?: string | null;
  person?: { id: number | null | undefined; name: string | null };
  linkText?: string | null;
  linkTo?: FieldLinkTarget;
  mono?: boolean;
  full?: boolean;
  stacked?: boolean;
  after?: string;
  badgeVariant?: BadgeVariant;
}

/** WHY: `hash` lands on a section or row of the record page (`route/leg-90761`). */
export type FieldLinkTarget = { path: RecordPath; params: Record<string, string>; hash?: string };

export type FieldGridRow = FieldPair[] | { divider: true } | { section: string };

/**
 * WHY: one copy rule for the whole grid, so FieldGrid.svelte only renders it. `copyable={false}`
 * switches a grid off, and a link to a record never copies. Where every value copies on click
 * (copyOnClick), every plain value copies and a website link opens, never copies; elsewhere a pair
 * copies only its own `copy` text, or its plain value when the grid says `copyable={true}`.
 */
export function pairCopyText(pair: FieldPair, copyable?: boolean): string | undefined {
  // MUST-MATCH(FieldGrid.svelte): the same priority the cell renders by.
  const kind = pair.valueSnippet
    ? 'snippet'
    : pair.externalHref != null && pair.externalHref !== ''
      ? 'external'
      : pair.linkTo
        ? 'record'
        : 'text';
  const everyValue = copyOnClick();
  if (copyable === false || kind === 'record' || (everyValue && kind === 'external')) return undefined;
  if (pair.copy !== undefined && pair.copy !== '') return pair.copy;
  const plainCopies = everyValue || copyable === true;
  return plainCopies && kind === 'text' && typeof pair.value === 'string' && pair.value !== '' ? pair.value : undefined;
}
