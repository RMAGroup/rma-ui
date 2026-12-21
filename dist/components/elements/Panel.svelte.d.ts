import type { Snippet } from 'svelte';
import { type BadgeVariant } from './Badge.svelte';
import type { PanelCreator } from './panelCreator';
interface Props {
    title?: string;
    /** WHY: the dot stays in the heading, held to the title, so a narrow island never starts a
     *  wrapped line with it. */
    titleDot?: boolean;
    subtitle?: string;
    labels?: Array<{
        text: string;
        variant: BadgeVariant;
    }>;
    head?: Snippet;
    count?: number;
    copyText?: string;
    /** WHY: icon-only controls (the table toggle, download) beside the copy icon; like it, they float on an untitled panel. */
    tools?: Snippet;
    creator?: PanelCreator | null;
    created?: string | null;
    /** WHY: keep it a small Link or a small Button, so it does not blow out the header row's height. */
    trailingActions?: Snippet;
    notice?: {
        severity: 'alert' | 'warning' | 'fyi';
        text: string;
    };
    /** WHY: while rows are ticked, the selection bar takes the header's place. */
    bar?: Snippet;
    /** WHY: in a paired DetailLayout, a wide table keeps the whole row instead of sharing it. */
    wide?: boolean;
    children: Snippet;
}
declare const Panel: import("svelte").Component<Props, {}, "">;
type Panel = ReturnType<typeof Panel>;
export default Panel;
