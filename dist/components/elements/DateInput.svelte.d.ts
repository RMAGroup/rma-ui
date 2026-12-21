interface Props {
    value: string;
    id?: string;
    name?: string;
    disabled?: boolean;
    required?: boolean;
    min?: string;
    max?: string;
    storageKey?: string;
    testid?: string;
    oninput?: (value: string) => void;
    onchange?: (value: string) => void;
}
declare const DateInput: import("svelte").Component<Props, {}, "value">;
type DateInput = ReturnType<typeof DateInput>;
export default DateInput;
