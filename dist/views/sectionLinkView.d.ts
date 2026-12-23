export interface SectionLinkView {
    id: string;
    label: string;
    href: string;
    count: string | null;
    missing: string | null;
    empty: boolean;
}
