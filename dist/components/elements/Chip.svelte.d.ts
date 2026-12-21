interface Props {
    label: string;
    onremove?: () => void;
    disabled?: boolean;
}
declare const Chip: import("svelte").Component<Props, {}, "">;
type Chip = ReturnType<typeof Chip>;
export default Chip;
