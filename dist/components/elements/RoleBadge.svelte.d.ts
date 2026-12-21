interface Props {
    name: string;
    selected?: boolean;
    onclick?: () => void;
    testid?: string;
}
declare const RoleBadge: import("svelte").Component<Props, {}, "">;
type RoleBadge = ReturnType<typeof RoleBadge>;
export default RoleBadge;
