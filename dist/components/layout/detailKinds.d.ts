import type { IconName } from '../icons/Icon.svelte';
import { type DetailKind } from '../../rmaUi';
export type { DetailKind };
export interface DetailKindInfo {
    label: string;
    icon: IconName;
}
export declare function detailKindInfo(kind: DetailKind): DetailKindInfo;
