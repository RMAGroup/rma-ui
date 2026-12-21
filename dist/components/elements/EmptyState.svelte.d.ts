import type { Snippet } from 'svelte';
interface Props {
    message?: string;
    children?: Snippet;
}
declare const EmptyState: import("svelte").Component<Props, {}, "">;
type EmptyState = ReturnType<typeof EmptyState>;
export default EmptyState;
