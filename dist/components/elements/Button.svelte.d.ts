import type { Snippet } from 'svelte';
import type { ClassValue } from 'svelte/elements';
import { type MutationName } from '../../rmaUi';
type GateProps = {
    operationName: MutationName;
    unauthorizedBehavior?: 'hide' | 'disable';
    ungated?: never;
} | {
    ungated: true;
    operationName?: never;
    unauthorizedBehavior?: never;
};
type BaseProps = {
    type?: 'primary' | 'default' | 'danger' | 'danger-trigger' | 'link';
    size?: 'xtra-small' | 'small' | 'medium' | 'large';
    disabled?: boolean;
    disabledWhenReadOnly?: boolean;
    /** WHY: the caller prints why this button is off (ActionReasons), so the permission notice is not also its hover title. */
    reasonShown?: boolean;
    onclick?: (e: MouseEvent) => void;
    onkeydown?: (e: KeyboardEvent) => void;
    tabindex?: number;
    children?: Snippet;
    icon?: Snippet;
    iconOnly?: boolean;
    title?: string;
    class?: ClassValue;
    testid?: string;
    autofocus?: boolean;
};
type Props = BaseProps & GateProps;
declare const Button: import("svelte").Component<Props, {}, "">;
type Button = ReturnType<typeof Button>;
export default Button;
