import type { Snippet } from 'svelte';
interface Props {
    summary: string;
    open: boolean;
    ontoggle: () => void;
    copyText?: string;
    testid: string;
    /** WHY: false where the page brings its own Panel (a title, a label, a notice); it must be the child itself, so it folds. */
    framed?: boolean;
    children: Snippet;
}
declare const RecordOverview: import("svelte").Component<Props, {}, "">;
type RecordOverview = ReturnType<typeof RecordOverview>;
export default RecordOverview;
