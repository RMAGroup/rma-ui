import type { Snippet } from 'svelte';
interface Props {
    title: string;
    subtitle?: string;
    testid: string;
    back: Snippet;
    controls?: Snippet;
    children: Snippet;
}
declare const FormPageShell: import("svelte").Component<Props, {}, "">;
type FormPageShell = ReturnType<typeof FormPageShell>;
export default FormPageShell;
