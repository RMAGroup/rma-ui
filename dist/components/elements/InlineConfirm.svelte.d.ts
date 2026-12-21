import type { Snippet } from 'svelte';
interface Props {
    prompt: string;
    detail?: Snippet;
    stacked?: boolean;
    children: Snippet;
}
declare const InlineConfirm: import("svelte").Component<Props, {}, "">;
type InlineConfirm = ReturnType<typeof InlineConfirm>;
export default InlineConfirm;
