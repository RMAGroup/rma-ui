import type { Snippet } from 'svelte';
import { type SectionNavigation } from '../../util/sectionNavigation.svelte';
interface Props {
    children: Snippet;
    rail?: Snippet;
    status?: Snippet;
    footer?: Snippet;
    nav?: SectionNavigation;
}
declare const FormLayout: import("svelte").Component<Props, {}, "">;
type FormLayout = ReturnType<typeof FormLayout>;
export default FormLayout;
