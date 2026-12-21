import type { Snippet } from 'svelte';
interface Props {
    testid?: string;
    singleRow?: boolean;
    lead: Snippet;
    controls?: Snippet;
    trailing?: Snippet;
}
declare const ViewToolbar: import("svelte").Component<Props, {}, "">;
type ViewToolbar = ReturnType<typeof ViewToolbar>;
export default ViewToolbar;
