import type { Snippet } from 'svelte';
import type { SubmitFilterView, TableFilterView } from '../../views/tableFilterView';
interface Props {
    filter: TableFilterView;
    submit: SubmitFilterView;
    testid: string;
    placeholder: string;
    ondownload: () => void;
    title?: string;
    notice?: string;
    pageFilter?: boolean;
    before?: Snippet;
    help?: Snippet;
    trailing?: Snippet;
}
declare const SubmitFilterBar: import("svelte").Component<Props, {}, "">;
type SubmitFilterBar = ReturnType<typeof SubmitFilterBar>;
export default SubmitFilterBar;
