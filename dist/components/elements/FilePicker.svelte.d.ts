interface Props {
    el?: HTMLInputElement | null;
    id?: string;
    name?: string;
    accept?: string;
    multiple?: boolean;
    disabled?: boolean;
    class?: string;
    testid?: string;
    onchange?: (files: FileList | null) => void;
    value?: File | null;
    hint?: string;
    chrome?: boolean;
    clearAfterPick?: boolean;
}
declare const FilePicker: import("svelte").Component<Props, {}, "el">;
type FilePicker = ReturnType<typeof FilePicker>;
export default FilePicker;
