export type DateFormat = 'yyyy-mm' | 'yyyy-mm-dd' | 'yyyy-mm-dd hh:mm' | 'yyyy-mm-dd hh:mm:ss' | 'compact' | 'hh:mm';
/** CONTRACT(Browser): native Date getters return local values, so UTC to local is implicit. */
export declare function formatServerDate(utcIso: string | null | undefined, format?: DateFormat, 
/** WHY: only a test passes it. */
now?: Date): string;
export declare function clientTimeZone(): string;
/** WHY: fixed width (`ddd hh:mm`) so durations line up; days pad to 3 digits and never truncate. */
export declare function formatElapsed(minutes: number): string;
/** WHY: computed once at call time, not a ticking clock: a snapshot list shows the time as of load. */
export declare function timeAgo(utcIso: string | null | undefined): string;
/** WHY: when `clipped`, callers add a `title` with the full value so it stays readable on hover. */
export declare function truncateText(value: unknown, n: number): {
    display: string;
    clipped: boolean;
};
/** CONTRACT(Logistics): a typed day (a trip's departure or arrival) is the day operators entered at
 *  the place, with no time zone, so it is read from the text and never moved into the browser's. */
export declare function typedDay(value: string | null | undefined): string;
/** CONTRACT(Logistics): a typed local time (a job's pickup or delivery) is read from the text like a
 *  typed day; most are midnight, which means "that day", so the time shows only when one was typed. */
export declare function typedDayAndTime(value: string | null | undefined): string;
