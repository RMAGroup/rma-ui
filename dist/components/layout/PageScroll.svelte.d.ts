import type { Snippet } from 'svelte';
interface Props {
    children: Snippet;
    testid?: string;
    class?: string;
}
declare const PageScroll: import("svelte").Component<Props, {}, "">;
type PageScroll = ReturnType<typeof PageScroll>;
export default PageScroll;
