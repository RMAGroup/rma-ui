export declare const ANY_DAYS = "any";
export declare const CHOSEN_DAYS = "chosen";
export interface DayPreset {
    value: string;
    label: string;
    from: string;
    to: string;
}
/** WHY: a past column (Created) looks back from today; an ahead column (ETA) looks forward. */
export declare function dayPresets(ahead: boolean, today: Date): DayPreset[];
export declare function dayChoiceItems(presets: readonly DayPreset[]): {
    value: string;
    label: string;
}[];
/** WHY: a range typed into the boxes that happens to equal a preset reads as that preset. */
export declare function dayChoiceOf(presets: readonly DayPreset[], from: string, to: string): string;
