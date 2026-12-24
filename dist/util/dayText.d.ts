export declare const DAY_FORMAT = "YYYY-MM-DD";
export declare function isDay(text: string): boolean;
/** WHY: 2026/12/7 and 20261207 can only mean one day; anything else is left as typed, to be corrected. */
export declare function tidyDay(text: string): string;
/** WHY: an empty end is open, so a range may have one day, two or none. */
export declare function dayRangeProblem(from: string, to: string): string;
