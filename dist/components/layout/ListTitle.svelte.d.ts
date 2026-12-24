interface Props {
    title: string;
    /** WHY: a side panel sits over a page that already has its h1 and its tab title. */
    inPanel?: boolean;
}
declare const ListTitle: import("svelte").Component<Props, {}, "">;
type ListTitle = ReturnType<typeof ListTitle>;
export default ListTitle;
