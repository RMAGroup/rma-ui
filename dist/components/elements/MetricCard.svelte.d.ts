export type MetricVariant = 'hero' | 'inline';
interface Props {
    variant?: MetricVariant;
    label: string;
    value: string | number;
}
declare const MetricCard: import("svelte").Component<Props, {}, "">;
type MetricCard = ReturnType<typeof MetricCard>;
export default MetricCard;
