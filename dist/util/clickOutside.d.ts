export interface ClickOutsideParams {
    active: boolean;
    onoutside: () => void;
}
export declare function clickOutside(node: HTMLElement, params: ClickOutsideParams): {
    update(next: ClickOutsideParams): void;
    destroy(): void;
};
