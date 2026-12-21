import type { StatusDisplay } from '$lib/util/statusMarks';

/** WHY: a missing value reads as Deactivated, the same as false. */
export function activeStatusDisplay(isActive: boolean | null | undefined): StatusDisplay {
  return isActive ? { label: 'Active', mark: 'done' } : { label: 'Deactivated', mark: 'off' };
}
