import type { AppPath, ResolvedAppPath } from '../../rmaUi';
export type OpenRecordPath = Extract<Exclude<AppPath, ResolvedAppPath>, `${string}/:id`>;
interface Props {
    path: OpenRecordPath;
    id: number;
}
declare const OpenRecordLink: import("svelte").Component<Props, {}, "">;
type OpenRecordLink = ReturnType<typeof OpenRecordLink>;
export default OpenRecordLink;
