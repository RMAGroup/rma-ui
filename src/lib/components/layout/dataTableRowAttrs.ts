// WHY: the class names live here, as strings, so a page never writes one.

import type { HTMLAttributes } from 'svelte/elements';

type RowAttrs = HTMLAttributes<HTMLTableRowElement>;

export const FINISHED_ROW_CLASS = 'dt-row--finished';

export const finishedRowAttrs = (finished: boolean): RowAttrs => (finished ? { class: FINISHED_ROW_CLASS } : {});

export const CHANGED_ROW_CLASS = 'dt-row--changed';

export const changedRowAttrs = (changed: boolean): RowAttrs => (changed ? { class: CHANGED_ROW_CLASS } : {});
