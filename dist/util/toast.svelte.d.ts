export declare const TOAST_MS = 6000;
declare class Toast {
    message: string;
    private timer;
    show: (text: string) => void;
    dismiss: () => void;
    private clearTimer;
}
export declare const toast: Toast;
export {};
