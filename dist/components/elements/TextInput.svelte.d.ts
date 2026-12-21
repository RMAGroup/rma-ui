type InputType = 'text' | 'tel' | 'email' | 'url' | 'search';
interface Props {
    value: string;
    type?: InputType;
    id?: string;
    name?: string;
    class?: string;
    placeholder?: string;
    title?: string;
    disabled?: boolean;
    required?: boolean;
    maxlength?: number;
    storageKey?: string;
    filterFocusTarget?: boolean;
    /** WHY: clearing calls only `oninput('')`; `onchange` and `oninputraw` are not called. */
    clearable?: boolean;
    testid?: string;
    sanitize?: (raw: string) => string;
    oninput?: (value: string) => void;
    oninputraw?: (e: InputEvent) => void;
    onchange?: (value: string) => void;
    onkeydown?: (e: KeyboardEvent) => void;
}
declare const TextInput: import("svelte").Component<Props, {}, "value">;
type TextInput = ReturnType<typeof TextInput>;
export default TextInput;
