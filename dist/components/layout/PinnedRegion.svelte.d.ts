import type { Snippet } from 'svelte';
interface Props {
    children: Snippet;
    testid?: string;
    filterRow?: boolean;
}
declare const PinnedRegion: import("svelte").Component<Props, {}, "">;
type PinnedRegion = ReturnType<typeof PinnedRegion>;
export default PinnedRegion;
