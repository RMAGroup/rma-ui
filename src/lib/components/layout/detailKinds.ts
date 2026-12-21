import type { IconName } from '$lib/components/icons/Icon.svelte';
import { rmaUi, type DetailKind } from '$lib/rmaUi';

export type { DetailKind };

export interface DetailKindInfo {
  label: string;
  icon: IconName;
}

// WHY: the table is the app's (configureRmaUi `detailKinds`): one key per detail page, each with its
// row in the app's naming-actions-and-pages kind-line table. A kind the app left out shows its key.
export function detailKindInfo(kind: DetailKind): DetailKindInfo {
  return rmaUi().detailKinds[kind] ?? { label: kind, icon: 'file' };
}
