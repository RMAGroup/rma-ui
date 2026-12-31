import { type ComboboxItem } from './comboboxHandler.svelte';
interface Props<V> {
    items: ComboboxItem<V>[];
    value: V | null;
    disabled?: boolean;
    placeholder?: string;
    loading?: boolean;
    allowFreeText?: boolean;
    clearAfterSelect?: boolean;
    showCode?: boolean;
    /** WHY: the items come matched and ranked by a server search, so they are shown as given. */
    searched?: boolean;
    /** WHY: for a list with always one entry chosen (a filter type): it opens on every entry and has no clear button. */
    choice?: boolean;
    /** WHY: free text with entries on offer (the invoice numbers another system holds): it opens on every entry and
     *  never needs one. With no entries it is a plain text box, and entries may come later without a new input. */
    suggests?: boolean;
    /** WHY: names the box for a screen reader and as its tooltip; the shared name "Search" says nothing beside other boxes. */
    label?: string;
    /** WHY: the chosen entry, for its label when a searched list does not hold it. */
    selectedItem?: ComboboxItem<V> | null;
    id?: string;
    /** WHY: named so the browser reports no unnamed field. */
    name?: string;
    size?: 'xtra-small' | 'small' | 'medium' | 'large';
    testid?: string;
    class?: string;
    onchange?: (value: V | null) => void;
    /** WHY: lets a caller fetch its items from the server as the person types. */
    oninput?: (text: string) => void;
    /** WHY: lets a searched list load its first entries before anything is typed. */
    onfocus?: () => void;
}
declare const Combobox: import("svelte").Component<Props<any>, {}, "">;
type Combobox = ReturnType<typeof Combobox>;
export default Combobox;
