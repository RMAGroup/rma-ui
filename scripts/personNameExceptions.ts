import type { PersonNameException } from './personNameRules';

// WHY: an entry that matches nothing fails the check, so this list only shrinks. A name with no id
// on a row needs no entry: `PersonName` and `person:` print it as plain text.
export const PERSON_NAME_EXCEPTIONS: readonly PersonNameException[] = [];
