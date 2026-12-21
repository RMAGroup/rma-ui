export declare function prefersReducedMotion(): boolean;
export declare function readDurationToken(token: string, fallbackMs: number): number;
export declare function motionDuration(token: string, fallbackMs: number): number;
/** WHY: the panel and its backdrop share one duration, so they finish together. */
export declare function slideDuration(): number;
export declare function scrollBehavior(): ScrollBehavior;
