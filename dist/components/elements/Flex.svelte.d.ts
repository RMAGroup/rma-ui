import type { Snippet } from 'svelte';
interface Props {
    direction?: 'row' | 'column';
    justifyContent?: 'start' | 'end' | 'center' | 'space-between' | 'space-around';
    alignItems?: 'start' | 'end' | 'center' | 'stretch' | 'baseline';
    gap?: 'none' | 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large';
    wrap?: boolean;
    inline?: boolean;
    children: Snippet;
    class?: string;
}
declare const Flex: import("svelte").Component<Props, {}, "">;
type Flex = ReturnType<typeof Flex>;
export default Flex;
