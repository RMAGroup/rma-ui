import type { Snippet } from 'svelte';
import type { ToneVariant } from '../../util/tone';
interface Props {
    message?: string;
    /** WHY: a sentence that holds a link needs markup in the same span; a warning still takes `message`. */
    children?: Snippet;
    variant?: ToneVariant;
    title?: string;
}
declare const StatusText: import("svelte").Component<Props, {}, "">;
type StatusText = ReturnType<typeof StatusText>;
export default StatusText;
