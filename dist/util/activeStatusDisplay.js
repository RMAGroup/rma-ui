/** WHY: a missing value reads as Deactivated, the same as false. */
export function activeStatusDisplay(isActive) {
    return isActive ? { label: 'Active', mark: 'done' } : { label: 'Deactivated', mark: 'off' };
}
