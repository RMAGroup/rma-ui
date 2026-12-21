interface Props {
    kind: 'tel' | 'mailto';
    value: string;
}
declare const ContactLink: import("svelte").Component<Props, {}, "">;
type ContactLink = ReturnType<typeof ContactLink>;
export default ContactLink;
