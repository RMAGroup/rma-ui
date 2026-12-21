interface Props {
    value: string | number;
    label?: string;
    onclick?: () => void;
    size?: 'sm' | 'md' | 'lg' | 'dashboard';
    tone?: 'accent' | 'attention' | 'plain' | 'neutral';
}
declare const Metric: import("svelte").Component<Props, {}, "">;
type Metric = ReturnType<typeof Metric>;
export default Metric;
