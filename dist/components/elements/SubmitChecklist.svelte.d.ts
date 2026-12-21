import { type MutationName } from '../../rmaUi';
import type { ChecklistItem } from './checklist';
interface Props {
    items: ChecklistItem[];
    operationName: MutationName;
    /** WHY: a form uses `disable`: its main action shows that it exists, with the permission tooltip. */
    unauthorizedBehavior?: 'hide' | 'disable';
    canSubmit: boolean;
    label: string;
    note?: string | null;
    /** WHY: why submit is off for this person, from the server's answer, printed under the button (ActionReasons). */
    reasons?: readonly string[];
    noteWarning?: boolean;
    onsubmit: () => void;
    title?: string;
    testid?: string;
    onjump?: (anchorId: string) => void;
}
declare const SubmitChecklist: import("svelte").Component<Props, {}, "">;
type SubmitChecklist = ReturnType<typeof SubmitChecklist>;
export default SubmitChecklist;
