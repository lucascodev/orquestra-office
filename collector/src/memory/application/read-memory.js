import { searchNotes } from "../domain/memory-search.js";
import { sessionMemoryTextOf } from "../domain/session-memory-text.js";
import { memoryProjectKeyOf } from "./project-of.js";

const NO_NOTES = Object.freeze([]);

/** Reads the memory: `book` holds the office's own notes and `memory` everything remembered, Claude Code's included. */
export function createReadMemory({ book, memory = book, projectNameOf = () => null }) {
  const notesAt = (projectRoot, source) => {
    const projectKey = memoryProjectKeyOf(projectRoot);
    return projectKey ? source.notesOf(projectKey) : NO_NOTES;
  };
  return {
    /** What a session starting in this folder receives as context, empty with no notes. Claude Code hands it its own. */
    forSession: (projectRoot) => sessionMemoryTextOf(notesAt(projectRoot, book)),
    search: ({ projectRoot, query }) => searchNotes(notesAt(projectRoot, memory), query),
    ofProject: (projectKey) => memory.notesOf(projectKey),
    // Every note with its project's name: the memory screen draws the graph from them, in the demo as well.
    all: () => {
      const notes = memory.all();
      const projectNames = Object.fromEntries([...new Set(notes.map((note) => note.projectKey))].map((key) => [key, projectNameOf(key) ?? null]));
      return { notes, projectNames };
    },
  };
}
