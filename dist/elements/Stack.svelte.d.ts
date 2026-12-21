import type { Snippet } from 'svelte';
interface Props {
    gap?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    children: Snippet;
}
declare const Stack: import("svelte").Component<Props, {}, "">;
type Stack = ReturnType<typeof Stack>;
export default Stack;
