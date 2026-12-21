// WHY: a date or a time is never broken across lines, so those runs are kept whole.

export interface CaptionPart {
  text: string;
  keep: boolean;
}

// WHY: a non-breaking space between date and time is allowed too.
const DATE_OR_TIME = /\d{4}-\d{2}-\d{2}(?:[\s ]\d{2}:\d{2})?|\d{2}-\d{2}[\s ]\d{2}:\d{2}|\d{2}:\d{2}/g;

export function captionParts(text: string): CaptionPart[] {
  const parts: CaptionPart[] = [];
  let at = 0;
  for (const m of text.matchAll(DATE_OR_TIME)) {
    if (m.index > at) parts.push({ text: text.slice(at, m.index), keep: false });
    parts.push({ text: m[0], keep: true });
    at = m.index + m[0].length;
  }
  if (at < text.length) parts.push({ text: text.slice(at), keep: false });
  return parts;
}
