import type { ChecklistItem } from './checklist';
interface Props {
    items: ChecklistItem[];
    testid?: string;
    onjump?: (anchorId: string) => void;
}
declare const Checklist: import("svelte").Component<Props, {}, "">;
type Checklist = ReturnType<typeof Checklist>;
export default Checklist;
