import { type StatusDisplay } from '../../util/statusMarks';
export type BadgeVariant = 'default' | 'danger' | 'info' | 'staging' | 'local' | 'kind' | 'tag' | 'waiting' | 'done' | 'attention';
interface Props {
    text?: string;
    variant?: BadgeVariant;
    status?: StatusDisplay | null;
    /** WHY: what a short badge means, on hover. */
    title?: string;
}
declare const Badge: import("svelte").Component<Props, {}, "">;
type Badge = ReturnType<typeof Badge>;
export default Badge;
