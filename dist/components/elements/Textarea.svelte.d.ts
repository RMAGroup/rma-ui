interface Props {
    value: string;
    id?: string;
    placeholder?: string;
    disabled?: boolean;
    required?: boolean;
    rows?: number;
    maxlength?: number;
    storageKey?: string;
    testid?: string;
    oninput?: (value: string) => void;
    onchange?: (value: string) => void;
}
declare const Textarea: import("svelte").Component<Props, {}, "value">;
type Textarea = ReturnType<typeof Textarea>;
export default Textarea;
