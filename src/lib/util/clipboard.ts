import { plainSpaces } from '$lib/util/separators';

// WHY: returns success and never alerts, so the caller owns the feedback. Every copy goes through
// here, so this is where the non-breaking separator spaces become plain spaces.
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    await navigator.clipboard.writeText(plainSpaces(text));
    return true;
  } catch {
    return false;
  }
}
