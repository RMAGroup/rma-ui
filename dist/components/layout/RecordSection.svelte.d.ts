import type { Snippet } from 'svelte';
interface Props {
    id: string;
    register?: (anchorId: string, el: Element | null, previous?: Element) => void;
    children: Snippet;
}
declare const RecordSection: import("svelte").Component<Props, {}, "">;
type RecordSection = ReturnType<typeof RecordSection>;
export default RecordSection;
