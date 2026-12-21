import type { Snippet } from 'svelte';
interface Props {
    full_width?: boolean;
    full_height?: boolean;
    children: Snippet;
}
declare const Container: import("svelte").Component<Props, {}, "">;
type Container = ReturnType<typeof Container>;
export default Container;
