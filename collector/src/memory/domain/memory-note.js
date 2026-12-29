import { cleanLineOf, cleanTextBlockOf } from "../../work/domain/values/clean-text.js";
import { MEMORY_LIMITS, NOTE_SOURCE } from "./memory-limits.js";

const TAG_SHAPE = /[^\p{L}\p{N}_-]+/gu;
const AUTHOR_LIMIT = 60;
const SESSION_ID_LIMIT = 100;
const SOURCES = new Set([NOTE_SOURCE.AGENT, NOTE_SOURCE.PERSON]);

function tagsOf(tags) {
  if (!Array.isArray(tags)) return [];
  const cleaned = tags
    .filter((tag) => typeof tag === "string")
    .map((tag) => tag.trim().toLowerCase().replace(TAG_SHAPE, "-").replace(/^-+|-+$/g, "").slice(0, MEMORY_LIMITS.TAG))
    .filter(Boolean);
  return [...new Set(cleaned)].slice(0, MEMORY_LIMITS.TAGS_PER_NOTE);
}

/**
 * What a note says, checked and cleaned the same way whoever writes it: secrets masked, sizes capped. Null when the note
 * would have no title or no text.
 */
export function noteDraftOf(input) {
  const title = cleanLineOf(input?.title, MEMORY_LIMITS.TITLE).trim();
  const text = cleanTextBlockOf(input?.text, MEMORY_LIMITS.TEXT).trim();
  if (!title || !text) return null;
  return { title, text, tags: tagsOf(input?.tags), isPinned: input?.isPinned === true };
}

/** Who wrote the note and from which session; nothing else about the writer is kept. */
export function noteOriginOf(input) {
  const source = SOURCES.has(input?.source) ? input.source : NOTE_SOURCE.PERSON;
  const author = cleanLineOf(input?.author, AUTHOR_LIMIT).trim() || null;
  const sessionId = typeof input?.sessionId === "string" && input.sessionId ? input.sessionId.slice(0, SESSION_ID_LIMIT) : null;
  return { source, author, sessionId };
}
