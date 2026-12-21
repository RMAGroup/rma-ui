import type { Snippet } from 'svelte';
interface Props {
    title: string;
    copyText?: string;
    tools?: Snippet;
    children: Snippet;
}
declare const MoneyBand: import("svelte").Component<Props, {}, "">;
type MoneyBand = ReturnType<typeof MoneyBand>;
export default MoneyBand;
