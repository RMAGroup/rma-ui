import type { Snippet } from 'svelte';
export interface ToolbarActionsArg {
    menu: boolean;
    secondaryClass?: string;
}
interface Props {
    actions: Snippet<[ToolbarActionsArg]>;
    hint?: string | null;
    related?: Snippet;
    back?: Snippet;
}
declare const ToolbarActions: import("svelte").Component<Props, {}, "">;
type ToolbarActions = ReturnType<typeof ToolbarActions>;
export default ToolbarActions;
