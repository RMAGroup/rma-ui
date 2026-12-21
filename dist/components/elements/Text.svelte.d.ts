import type { Snippet } from 'svelte';
interface Props {
    text?: string;
    children?: Snippet;
    copyable?: boolean;
    class?: string;
    title?: string;
}
declare const Text: import("svelte").Component<Props, {}, "">;
type Text = ReturnType<typeof Text>;
export default Text;
