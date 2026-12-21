import type { Snippet } from 'svelte';
interface Props {
    title: string;
    /** WHY: `content`, not `children`, so it does not collide with the children snippet the panels use. */
    content: Snippet;
    size?: 'small' | 'xtra-small';
    width?: string;
}
declare const HelpButton: import("svelte").Component<Props, {}, "">;
type HelpButton = ReturnType<typeof HelpButton>;
export default HelpButton;
