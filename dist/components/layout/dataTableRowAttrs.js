// WHY: the class names live here, as strings, so a page never writes one.
export const FINISHED_ROW_CLASS = 'dt-row--finished';
export const finishedRowAttrs = (finished) => (finished ? { class: FINISHED_ROW_CLASS } : {});
export const CHANGED_ROW_CLASS = 'dt-row--changed';
export const changedRowAttrs = (changed) => (changed ? { class: CHANGED_ROW_CLASS } : {});
