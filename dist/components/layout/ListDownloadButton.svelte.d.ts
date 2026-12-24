import type { TableFilterView } from '../../views/tableFilterView';
interface Props {
    filter: TableFilterView;
    testid: string;
    ondownload: () => void;
}
declare const ListDownloadButton: import("svelte").Component<Props, {}, "">;
type ListDownloadButton = ReturnType<typeof ListDownloadButton>;
export default ListDownloadButton;
