<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';
  import { rmaUi, type MutationName } from '../../rmaUi';
  import { buttonGate, READ_ONLY_NOTICE } from '../../auth/buttonGate';

  // WHY: every Button declares exactly one gate, `operationName` (the mutation it fires or whose form
  // it opens, checked through the app's access.canPerform) or `ungated` (it changes no server data);
  // leaving both off or giving both fails svelte-check (GateProps). There is deliberately no role
  // prop: a gate names an operation, never a role, and server authorization stays authoritative.
  // `disabledWhenReadOnly` keeps the read-only check here, so a mutating button opts in with one prop.

  // WHY: `primary` is the one filled button of a page or form, its main action (validate-primary-buttons);
  // `default` is a neutral outline; `danger` is the final confirm of a destructive action, the only red
  // fill; `danger-trigger` opens a destructive action and is never filled.

  // WHY: the other member's keys are optional `never`, so a caller giving both or neither matches
  // no member, and destructuring still type-checks.
  type GateProps =
    | { operationName: MutationName; unauthorizedBehavior?: 'hide' | 'disable'; ungated?: never }
    | { ungated: true; operationName?: never; unauthorizedBehavior?: never };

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

  let {
    type = 'default',
    size,
    disabled = false,
    disabledWhenReadOnly = false,
    reasonShown = false,
    operationName,
    ungated,
    unauthorizedBehavior = 'hide',
    onclick,
    onkeydown,
    tabindex,
    children,
    icon,
    iconOnly = false,
    title,
    class: className,
    testid,
    autofocus,
  }: Props = $props();

  const classes = $derived([
    'button',
    type === 'link' ? 'link' : '',
    type !== 'default' && type !== 'link' ? type : '',
    size ? size : '',
    icon ? 'has-icon' : '',
    iconOnly ? 'icon-only' : '',
    className,
  ]);

  // WHY: fails closed: only `ungated` allows without a check, so a Button that reaches runtime with
  // neither prop (a spread slipping past the Props type) is hidden, never shown.
  const gate = () =>
    buttonGate(
      // permissions-map: ignore - the Button gate itself; every Button is listed as a Button row
      ungated ? true : operationName ? rmaUi().access.canPerform(operationName) : false,
      rmaUi().access.loaded(),
      unauthorizedBehavior,
    );

  const locked = () => !!operationName && rmaUi().access.afterAction.locked;
  const recordBlock = () => (operationName ? rmaUi().access.recordBlock?.(operationName) : undefined);

  // WHY: an icon-only button's title is its name, so the reason it cannot be used goes on a second line.
  const disabledReason = () =>
    (reasonShown ? undefined : gate().notice) ?? (disabledWhenReadOnly && rmaUi().app.readOnlyMode() ? READ_ONLY_NOTICE : undefined) ?? recordBlock() ?? (locked() ? rmaUi().access.afterAction.notice : undefined);
  const titleWithReason = () => {
    const reason = disabledReason();
    return reason && title ? `${title}\n${reason}` : (reason ?? title);
  };
</script>

{#if !gate().hidden}
  <!-- WHY: autofocus is the caller's deliberate choice (a modal's default action). -->
  <!-- svelte-ignore a11y_autofocus -->
  <button
    type="button"
    class={classes}
    disabled={disabled || gate().disabled || locked() || recordBlock() !== undefined || (disabledWhenReadOnly && rmaUi().app.readOnlyMode())}
    title={titleWithReason()}
    data-testid={testid}
    {autofocus}
    {onclick}
    {onkeydown}
    {tabindex}
  >
    {#if icon}{@render icon()}{/if}
    {#if !iconOnly && children}{@render children()}{/if}
  </button>
{/if}
