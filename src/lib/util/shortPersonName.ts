const TITLES = new Set(['miss', 'ms', 'mr', 'mrs', 'dr', 'khun']);

const isTitle = (word: string): boolean => TITLES.has(word.replace(/\.$/, '').toLowerCase());

/** WHY: a table column of full names ("Ms. Arunroje Poonpermpholsiri") is the widest on the page;
 *  staff go by their first name, so a table shows "Arunroje P." and the full name on hover. */
export function shortPersonName(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const named = words.length > 1 && isTitle(words[0]) ? words.slice(1) : words;
  if (named.length < 2) return named.join(' ');
  return `${named[0]} ${named[named.length - 1][0].toUpperCase()}.`;
}
