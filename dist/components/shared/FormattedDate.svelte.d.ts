import { type DateFormat } from '../../util/formatDate';
interface Props {
    value: string | null | undefined;
    format?: DateFormat;
    fallback?: string;
}
declare const FormattedDate: import("svelte").Component<Props, {}, "">;
type FormattedDate = ReturnType<typeof FormattedDate>;
export default FormattedDate;
