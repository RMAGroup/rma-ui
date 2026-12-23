import type { SectionLinkView } from '../../views/sectionLinkView';
interface Props {
    link: Pick<SectionLinkView, 'count' | 'missing'>;
}
declare const SectionMarks: import("svelte").Component<Props, {}, "">;
type SectionMarks = ReturnType<typeof SectionMarks>;
export default SectionMarks;
