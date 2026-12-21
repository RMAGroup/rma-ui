export declare function dismissOutside(node: HTMLElement, onDismiss: () => void): {
    update(next: () => void): void;
    destroy(): void;
};
