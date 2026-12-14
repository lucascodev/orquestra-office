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
    // Every note with its project's name: the memory screen draws the graph from them, in the demo as well.
    all: () => {
      const notes = book.all();
      const projectNames = Object.fromEntries([...new Set(notes.map((note) => note.projectKey))].map((key) => [key, projectNameOf(key) ?? null]));
      return { notes, projectNames };
    },
    counts: () => book.counts(),
  };
}
