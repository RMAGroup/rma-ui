import type { HTMLAttributes } from 'svelte/elements';
type RowAttrs = HTMLAttributes<HTMLTableRowElement>;
export declare const FINISHED_ROW_CLASS = "dt-row--finished";
export declare const finishedRowAttrs: (finished: boolean) => RowAttrs;
export declare const CHANGED_ROW_CLASS = "dt-row--changed";
export declare const changedRowAttrs: (changed: boolean) => RowAttrs;
export {};
