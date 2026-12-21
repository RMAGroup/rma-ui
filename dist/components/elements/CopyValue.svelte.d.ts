import type { Snippet } from 'svelte';
interface Props {
    text: string;
    class?: string;
    children: Snippet;
}
declare const CopyValue: import("svelte").Component<Props, {}, "">;
type CopyValue = ReturnType<typeof CopyValue>;
export default CopyValue;
