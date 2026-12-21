import type { Snippet } from 'svelte';
interface Props {
    value: string;
    id?: string;
    /** WHY: named so the browser reports no unnamed field. */
    name?: string;
    disabled?: boolean;
    title?: string;
    storageKey?: string;
    testid?: string;
    onchange?: (value: string) => void;
    children: Snippet;
}
declare const Select: import("svelte").Component<Props, {}, "value">;
type Select = ReturnType<typeof Select>;
export default Select;
