interface Props {
    value: number | null;
    id?: string;
    name?: string;
    placeholder?: string;
    disabled?: boolean;
    required?: boolean;
    min?: number;
    max?: number;
    step?: number;
    storageKey?: string;
    testid?: string;
    oninput?: (value: number | null) => void;
    onchange?: (value: number | null) => void;
}
declare const NumberInput: import("svelte").Component<Props, {}, "value">;
type NumberInput = ReturnType<typeof NumberInput>;
export default NumberInput;
