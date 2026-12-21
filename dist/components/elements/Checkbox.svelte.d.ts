import type { MarkKind } from '../../util/statusMarks';
interface Props {
    checked: boolean;
    id?: string;
    name?: string;
    disabled?: boolean;
    label?: string;
    /** WHY: names a box that has no label of its own, such as a table row's tick. */
    ariaLabel?: string;
    count?: number;
    mark?: MarkKind | null;
    testid?: string;
    onchange?: (checked: boolean) => void;
}
declare const Checkbox: import("svelte").Component<Props, {}, "checked">;
type Checkbox = ReturnType<typeof Checkbox>;
export default Checkbox;
