import { LOCALE } from "../../data/text/pt-br/locale.js";

const DIACRITICS = /\p{Diacritic}/gu;
const SPACES = /\s+/;

const normalized = (text) => (text ?? "").normalize("NFD").replace(DIACRITICS, "").toLocaleLowerCase(LOCALE);

export const wordsOf = (query) => normalized(query).split(SPACES).filter(Boolean);

// Accents and case never keep a word from being found: "memoria" finds "Memória".
export function matchesAll(words, fields) {
  const haystack = normalized(fields.join(" "));
  return words.every((word) => haystack.includes(word));
}

// One unit in, one unit out, so a place found in the folded text is the same place in the text as it was written.
const foldedUnits = (text) => Array.from({ length: text.length }, (_, at) => normalized(text[at])[0] ?? text[at]).join("");

function hitUnits(text, words) {
  const folded = foldedUnits(text);
  const hits = new Array(text.length).fill(false);
  for (const word of words) {
    for (let at = folded.indexOf(word); at >= 0; at = folded.indexOf(word, at + word.length)) hits.fill(true, at, at + word.length);
  }
  return hits;
}

/** The text cut where the words searched for start and end, to mark them on the screen. */
export function matchingParts(text, words) {
  if (words.length === 0 || !text) return [{ text, isMatch: false }];
  const hits = hitUnits(text, words);
  const parts = [];
  let start = 0;
  for (let at = 1; at <= text.length; at += 1) {
    if (at < text.length && hits[at] === hits[start]) continue;
    parts.push({ text: text.slice(start, at), isMatch: hits[start] });
    start = at;
  }
  return parts;
}
