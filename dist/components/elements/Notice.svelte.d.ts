import type { Snippet } from 'svelte';
import type { MarkKind } from '../../util/statusMarks';
interface Props {
    severity: 'alert' | 'warning' | 'fyi' | 'success';
    headline?: string;
    mark?: MarkKind;
    stack?: boolean;
    testid?: string;
    target?: string;
    children?: Snippet;
    actions?: Snippet;
}
declare const Notice: import("svelte").Component<Props, {}, "">;
type Notice = ReturnType<typeof Notice>;
export default Notice;
