import type { StatusDisplay } from './statusMarks';
/** WHY: a missing value reads as Deactivated, the same as false. */
export declare function activeStatusDisplay(isActive: boolean | null | undefined): StatusDisplay;
