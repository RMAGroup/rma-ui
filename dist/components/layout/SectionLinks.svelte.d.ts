import type { SectionLinkView } from '../../views/sectionLinkView';
interface Props {
    links: SectionLinkView[];
    activeId: string;
    onselect: (id: string) => void;
}
declare const SectionLinks: import("svelte").Component<Props, {}, "">;
type SectionLinks = ReturnType<typeof SectionLinks>;
export default SectionLinks;
