interface PersistOptions {
    key: string | undefined | null;
    setValue: (stored: string) => void;
    getValue: () => string;
}
export declare function persistToStorage(node: HTMLElement, options: PersistOptions): {
    update(newOptions: PersistOptions): void;
    destroy(): void;
};
export {};
