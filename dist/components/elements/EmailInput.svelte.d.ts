interface Props {
    value: string;
    id?: string;
    placeholder?: string;
    disabled?: boolean;
    class?: string;
    inlineError?: boolean;
    oninput?: (value: string) => void;
    onchange?: (value: string) => void;
}
declare const EmailInput: import("svelte").Component<Props, {}, "value">;
type EmailInput = ReturnType<typeof EmailInput>;
export default EmailInput;
