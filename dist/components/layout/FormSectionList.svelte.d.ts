import { type SectionViewModel } from '../../util/sectionNavigation.svelte';
interface Props {
    sections: SectionViewModel[];
    activeId: string;
    onselect: (anchorId: string) => void;
    submit?: {
        anchorId: string;
        label: string;
        done: boolean;
    };
}
declare const FormSectionList: import("svelte").Component<Props, {}, "">;
type FormSectionList = ReturnType<typeof FormSectionList>;
export default FormSectionList;
