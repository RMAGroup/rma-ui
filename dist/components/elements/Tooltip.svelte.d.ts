import type { Snippet } from 'svelte';
import type { Placement } from '@floating-ui/dom';
interface Props {
    children: Snippet;
    tooltip?: Snippet;
    text?: string;
    placement?: Placement;
    width?: string;
    block?: boolean;
}
declare const Tooltip: import("svelte").Component<Props, {}, "">;
type Tooltip = ReturnType<typeof Tooltip>;
export default Tooltip;
