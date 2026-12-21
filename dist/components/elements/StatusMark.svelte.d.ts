import { type MarkKind } from '../../util/statusMarks';
interface Props {
    mark: MarkKind | null;
    label?: string;
}
declare const StatusMark: import("svelte").Component<Props, {}, "">;
type StatusMark = ReturnType<typeof StatusMark>;
export default StatusMark;
