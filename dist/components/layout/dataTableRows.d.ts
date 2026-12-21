import type { SortDir } from '../../views/dataTableColumn';
export declare function compareValues(a: unknown, b: unknown): number;
export declare function sortRows<T extends object>(rows: readonly T[], key: (keyof T & string) | null, direction: SortDir): readonly T[];
/** WHY: a wrong limit never hides rows. */
export declare function limitRows<T>(sorted: readonly T[], max: number | undefined): readonly T[];
export declare function visibleRows<T extends object>(rows: readonly T[], key: (keyof T & string) | null, direction: SortDir, max: number | undefined): readonly T[];
