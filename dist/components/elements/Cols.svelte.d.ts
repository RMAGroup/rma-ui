import type { Snippet } from 'svelte';
interface Props {
    max?: 1 | 2 | 3 | 4;
    min?: string;
    gap?: 'default' | 'sm';
    /**
     * WHY: only correct with `max={2}`: the rule (`.cols--fill > :last-child:nth-child(odd)`) assumes
     * two columns, so `fill` is ignored for any other `max` rather than throwing a shared cell onto a
     * row of its own.
     */
    fill?: boolean;
    children: Snippet;
}
declare const Cols: import("svelte").Component<Props, {}, "">;
type Cols = ReturnType<typeof Cols>;
export default Cols;
