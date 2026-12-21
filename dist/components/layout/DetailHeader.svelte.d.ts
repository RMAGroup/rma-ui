import type { Snippet } from 'svelte';
import { type ResolvedAppPath } from '../../rmaUi';
import { type DetailKind } from './detailKinds';
import { type ToolbarActionsArg } from './ToolbarActions.svelte';
interface Props {
    kind: DetailKind;
    kindDetail?: string;
    /** WHY: on a one-line header the record's number links to its list, so the page needs no back link. */
    kindPath?: ResolvedAppPath;
    title: string;
    subtitle?: string;
    description?: string;
    line?: Snippet;
    lead?: Snippet;
    groups?: Snippet<[ToolbarActionsArg]>[];
    extra?: Snippet<[ToolbarActionsArg]>;
    /** WHY: at most one or two, and never an action (naming-actions-and-pages). */
    related?: Snippet;
    back?: Snippet;
    hint?: string | null;
    /** WHY: why a drawn button is off, from the server's answer, as page text under the buttons (ActionReasons). */
    reasons?: readonly string[];
    testid?: string;
    titleTestid?: string;
    /** WHY: the record's number before the title and the subtitle after the lead, on one line, so
     *  the page keeps its height for the record. */
    oneLine?: boolean;
}
declare const DetailHeader: import("svelte").Component<Props, {}, "">;
type DetailHeader = ReturnType<typeof DetailHeader>;
export default DetailHeader;
