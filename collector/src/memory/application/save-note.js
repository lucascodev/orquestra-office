import { MEMORY_OUTCOME } from "../domain/memory-book.js";
import { NOTE_SOURCE } from "../domain/memory-limits.js";
import { memoryProjectKeyOf } from "./project-of.js";

/** An agent saves a note in the project it works in, found from its folder. */
export function createSaveAgentNote({ book }) {
  return function saveAgentNote({ projectRoot, title, text, tags, isPinned, author, sessionId }) {
    const projectKey = memoryProjectKeyOf(projectRoot);
    if (!projectKey) return { outcome: MEMORY_OUTCOME.INVALID };
    return book.save({ projectKey, title, text, tags, isPinned, author, sessionId, source: NOTE_SOURCE.AGENT });
  };
}

/** A person writes or edits a note on the memory screen, in the project the screen shows. */
export function createSavePersonNote({ book }) {
  return function savePersonNote({ projectKey, id = null, title, text, tags, isPinned }) {
    return book.save({ projectKey, id, title, text, tags, isPinned, source: NOTE_SOURCE.PERSON });
  };
}
