import { MediaQuery } from 'svelte/reactivity';

// MUST-MATCH(elements.css): `.vr-layout--status` uses the same 1420px breakpoint. FormLayout reads
// this to decide where the one status panel renders, so there is never a hidden copy.
export const WIDE_FORM_QUERY = '(min-width: 1420px)';
export const wideFormFrame = typeof window === 'undefined' ? undefined : new MediaQuery(WIDE_FORM_QUERY);
