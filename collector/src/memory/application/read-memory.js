import { memoryGraphOf } from "../domain/memory-graph.js";
import { searchNotes } from "../domain/memory-search.js";
import { sessionMemoryTextOf } from "../domain/session-memory-text.js";
import { memoryProjectKeyOf } from "./project-of.js";

const NO_NOTES = Object.freeze([]);

export function createReadMemory({ book, projectNameOf = () => null }) {
  const notesAt = (projectRoot) => {
    const projectKey = memoryProjectKeyOf(projectRoot);
    return projectKey ? book.notesOf(projectKey) : NO_NOTES;
  };
  return {
    /** What a session starting in this folder receives as context: empty with no notes. */
    forSession: (projectRoot) => sessionMemoryTextOf(notesAt(projectRoot)),
    search: ({ projectRoot, query }) => searchNotes(notesAt(projectRoot), query),
    ofProject: (projectKey) => book.notesOf(projectKey),
    graph: () => memoryGraphOf(book.all(), projectNameOf),
    counts: () => book.counts(),
  };
}
