export type IconName = 'lock' | 'lock-open' | 'pin' | 'pin-off' | 'trash' | 'clock' | 'help-circle' | 'eye' | 'download' | 'upload' | 'open' | 'file-x' | 'undo' | 'users' | 'user' | 'arrow-left' | 'chevrons-left' | 'chevrons-right' | 'pencil' | 'chevron-right' | 'chevron-down' | 'copy' | 'check' | 'receipt' | 'list' | 'building' | 'file' | 'file-text' | 'link' | 'landmark' | 'credit-card' | 'mail' | 'truck' | 'plane' | 'ship' | 'train' | 'package';
interface Props {
    name: IconName;
    size?: number;
}
declare const Icon: import("svelte").Component<Props, {}, "">;
type Icon = ReturnType<typeof Icon>;
export default Icon;
