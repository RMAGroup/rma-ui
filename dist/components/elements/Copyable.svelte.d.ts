import type { Snippet } from 'svelte';
interface Props {
    text: string;
    class?: string;
    children: Snippet;
}
declare const Copyable: import("svelte").Component<Props, {}, "">;
type Copyable = ReturnType<typeof Copyable>;
export default Copyable;
