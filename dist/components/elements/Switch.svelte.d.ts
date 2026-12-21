interface Props {
    checked: boolean;
    label?: string;
    disabled?: boolean;
    id?: string;
    testid?: string;
    onchange?: (checked: boolean) => void;
}
declare const Switch: import("svelte").Component<Props, {}, "checked">;
type Switch = ReturnType<typeof Switch>;
export default Switch;
