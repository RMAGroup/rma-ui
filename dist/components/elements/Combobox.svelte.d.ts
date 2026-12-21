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
    /** WHY: the chosen entry, for its label when a searched list does not hold it. */
    selectedItem?: ComboboxItem<V> | null;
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
