export type OverflowReport = (overflowing: boolean) => void;
export declare function reportOverflow(node: HTMLElement, report: OverflowReport): {
    update(next: OverflowReport): void;
    destroy(): void;
};
