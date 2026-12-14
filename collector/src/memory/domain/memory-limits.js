// How much one project's memory holds. A note is a short fact, not a document: the whole memory of a project has to fit,
// summarized, in what a session receives when it starts.
export const MEMORY_LIMITS = Object.freeze({
  TITLE: 120,
  TEXT: 4_000,
  TAG: 40,
  TAGS_PER_NOTE: 8,
  NOTES_PER_PROJECT: 300,
  SEARCH_RESULTS: 20,
});

// Who wrote a note: an agent, through the office's memory tools, or a person, on the memory screen.
export const NOTE_SOURCE = Object.freeze({ AGENT: "agent", PERSON: "person" });
