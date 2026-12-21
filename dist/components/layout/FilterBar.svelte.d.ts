import type { Snippet } from 'svelte';
import type { TableFilterView } from '../../views/tableFilterView';
interface Props {
    filter: TableFilterView;
    testid: string;
    placeholder: string;
    ondownload: () => void;
    title?: string;
    /** WHY: what the list holds when it is cut ("Newest 500 of 5,121 shipments"), muted after the title. */
    subtitle?: string;
    notice?: string;
    /** WHY: the bar is a side panel's header, so it ends with the panel's close button. */
    onclose?: () => void;
    /** WHY: the page's own list takes the F shortcut; a table inside a panel never does. */
    pageFilter?: boolean;
    /** WHY: a back link to the page a list was opened from comes before the title. */
    before?: Snippet;
    /** WHY: a page's help button sits beside its title, as on a page with its own toolbar. */
    help?: Snippet;
    /** WHY: the page's one primary action, last on its title line, as on a page with its own toolbar. */
    trailing?: Snippet;
    /** WHY: a page's own control that asks the server another question (a date window), after the choices. */
    extra?: Snippet;
}
declare const FilterBar: import("svelte").Component<Props, {}, "">;
type FilterBar = ReturnType<typeof FilterBar>;
export default FilterBar;
