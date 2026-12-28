import { foldText } from "../../shared/text/fold-text.js";
import { MEMORY_LIMITS } from "./memory-limits.js";

const WORD = /[\p{L}\p{N}_-]+/gu;
const TITLE_WEIGHT = 3;
const TAG_WEIGHT = 2;

const wordsOf = (text) => (foldText(text).match(WORD) ?? []).filter((word) => word.length > 1);

function scoreOf(note, words) {
  const title = foldText(note.title);
  const text = foldText(note.text);
  return words.reduce((score, word) => score
    + (title.includes(word) ? TITLE_WEIGHT : 0)
    + (note.tags.some((tag) => foldText(tag).includes(word)) ? TAG_WEIGHT : 0)
    + (text.includes(word) ? 1 : 0), 0);
}

/**
 * The notes of a project that match the words asked, best first. With no words, the pinned and most recent notes come back,
 * so asking with nothing is a way to read the memory.
 */
export function searchNotes(notes, query, limit = MEMORY_LIMITS.SEARCH_RESULTS) {
  const words = wordsOf(query);
  if (words.length === 0) return notes.slice(0, limit);
  return notes
    .map((note) => ({ note, score: scoreOf(note, words) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.note.updatedAt - a.note.updatedAt)
    .slice(0, limit)
    .map(({ note }) => note);
}
