import type { Snippet } from 'svelte';
interface Props {
    variant?: 'warning' | 'danger';
    testid?: string;
    children: Snippet;
}
declare const NoticePill: import("svelte").Component<Props, {}, "">;
type NoticePill = ReturnType<typeof NoticePill>;
export default NoticePill;
