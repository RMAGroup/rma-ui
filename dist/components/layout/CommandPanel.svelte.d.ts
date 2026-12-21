import type { Snippet } from 'svelte';
interface Props {
    title?: string;
    subtitle?: string;
    /** WHY: a slideout that asks you to act says "Cancel"; one that only shows things passes "Close". */
    cancelLabel?: string;
    onclose: () => void;
    titleContent?: Snippet;
    subtitleContent?: Snippet;
    headerContent?: Snippet;
    children: Snippet;
    footerActions?: Snippet;
    errorContent?: Snippet;
    headerActions?: Snippet;
    /** WHY: no top padding, so the DataTable's sticky header pins flush to the scroll top. */
    tableBody?: boolean;
}
declare const CommandPanel: import("svelte").Component<Props, {}, "">;
type CommandPanel = ReturnType<typeof CommandPanel>;
export default CommandPanel;
