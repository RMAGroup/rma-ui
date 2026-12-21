import { type FieldGridRow } from './fieldGrid';
interface Props {
    columns?: 1 | 2 | 3;
    copyable?: boolean;
    rows: FieldGridRow[];
}
declare const FieldGrid: import("svelte").Component<Props, {}, "">;
type FieldGrid = ReturnType<typeof FieldGrid>;
export default FieldGrid;
