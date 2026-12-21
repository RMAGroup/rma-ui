export declare class RowSelection<K extends string | number = number> {
    private picked;
    ids: K[];
    count: number;
    has: (id: K) => boolean;
    toggle: (id: K, on: boolean) => void;
    allOf: (ids: readonly K[]) => boolean;
    setAll: (ids: readonly K[], on: boolean) => void;
    keepOnly: (ids: readonly K[]) => void;
    clear: () => void;
}
