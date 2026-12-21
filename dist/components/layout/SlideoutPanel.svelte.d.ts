import type { Snippet } from 'svelte';
interface Props {
    show?: boolean;
    width?: string;
    right?: boolean;
    style?: string;
    onclose?: () => void;
    shouldCloseOnEscape?: () => boolean;
    header?: Snippet;
    children?: Snippet;
    footer?: Snippet;
}
declare const SlideoutPanel: import("svelte").Component<Props, {}, "show">;
type SlideoutPanel = ReturnType<typeof SlideoutPanel>;
export default SlideoutPanel;
