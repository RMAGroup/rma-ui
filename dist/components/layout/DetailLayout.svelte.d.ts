import type { Snippet } from 'svelte';
interface Props {
    main: Snippet;
    evidence?: Snippet;
    wideEvidence?: boolean;
    calm?: boolean;
    evidenceFirst?: boolean;
    paired?: boolean;
}
declare const DetailLayout: import("svelte").Component<Props, {}, "">;
type DetailLayout = ReturnType<typeof DetailLayout>;
export default DetailLayout;
