export declare const COPIED_FLASH_MS = 1200;
/** WHY: a link or button inside the value does its own job, and a person selecting part of it wants the selection. */
export declare function shouldCopyOnClick(target: EventTarget | null, selection: string): boolean;
