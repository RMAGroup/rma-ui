import type { Snippet } from 'svelte';
interface Props {
    label?: string;
    mandatory?: boolean;
    satisfied?: boolean;
    for?: string;
    fullWidth?: boolean;
    type?: 'checkbox';
    hint?: string;
    /** WHY: it takes the hint's place in the label row, so an error appearing never changes the
     *  field's height or shifts the grid. */
    error?: string;
    /** WHY: where a prefilled value came from ("You", "Your last on Import"), so a guess is never
     *  silent; the caller clears it once the person changes the value. */
    source?: string | null;
    /** WHY: the tint alone, for fields whose source is named once beside them (a row's head), not on every field. */
    prefilled?: boolean;
    children: Snippet;
}
declare const FormField: import("svelte").Component<Props, {}, "">;
type FormField = ReturnType<typeof FormField>;
export default FormField;
