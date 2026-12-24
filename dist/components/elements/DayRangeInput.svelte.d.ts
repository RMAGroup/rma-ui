interface Props {
    from: string;
    to: string;
    name: string;
    testid?: string;
    onchange: (from: string, to: string) => void;
    onenter?: () => void;
}
declare const DayRangeInput: import("svelte").Component<Props, {}, "">;
type DayRangeInput = ReturnType<typeof DayRangeInput>;
export default DayRangeInput;
