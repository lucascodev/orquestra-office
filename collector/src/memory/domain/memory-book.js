import { MEMORY_LIMITS } from "./memory-limits.js";
import { noteDraftOf, noteOriginOf } from "./memory-note.js";

export const MEMORY_OUTCOME = Object.freeze({
  SAVED: "saved",
  INVALID: "invalid",
  FULL: "full",
  NOT_FOUND: "not-found",
});

const byPinnedThenRecent = (a, b) => Number(b.isPinned) - Number(a.isPinned) || b.updatedAt - a.updatedAt;
const sameTitle = (a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }) === 0;

// A note read back from disk goes through the same checks as a new one, so a hand-edited file cannot bring in more.
function restoredNote(saved) {
  const draft = noteDraftOf(saved);
  if (!draft || typeof saved.id !== "string" || typeof saved.projectKey !== "string" || !saved.projectKey) return null;
  const createdAt = Number.isFinite(saved.createdAt) ? saved.createdAt : 0;
  const updatedAt = Number.isFinite(saved.updatedAt) ? saved.updatedAt : createdAt;
  return { id: saved.id, projectKey: saved.projectKey, ...draft, ...noteOriginOf(saved), createdAt, updatedAt };
}

/**
 * Every project's memory: short notes, each in one project. A note with the title of another in the same project replaces
 * it, so an agent that saves the same fact twice keeps one note.
 */
export function createMemoryBook({ saved = null, now = Date.now, newId = () => crypto.randomUUID() } = {}) {
  const notes = new Map();
  const listeners = new Set();
  let version = 0;

  for (const note of Array.isArray(saved?.notes) ? saved.notes : []) {
    const restored = restoredNote(note);
    if (restored) notes.set(restored.id, restored);
  }

  function changed() {
    version += 1;
    listeners.forEach((listener) => listener());
  }

  const notesOf = (projectKey) => [...notes.values()].filter((note) => note.projectKey === projectKey).sort(byPinnedThenRecent);

  function save({ projectKey, id = null, ...input }) {
    const draft = noteDraftOf(input);
    if (!draft || typeof projectKey !== "string" || !projectKey) return { outcome: MEMORY_OUTCOME.INVALID };
    const ofProject = notesOf(projectKey);
    const existing = id ? notes.get(id) : ofProject.find((note) => sameTitle(note.title, draft.title));
    if (id && (!existing || existing.projectKey !== projectKey)) return { outcome: MEMORY_OUTCOME.NOT_FOUND };
    if (!existing && ofProject.length >= MEMORY_LIMITS.NOTES_PER_PROJECT) return { outcome: MEMORY_OUTCOME.FULL };
    const at = now();
    const note = existing
      ? { ...existing, ...draft, isPinned: input.isPinned === undefined ? existing.isPinned : draft.isPinned, updatedAt: at }
      : { id: newId(), projectKey, ...draft, ...noteOriginOf(input), createdAt: at, updatedAt: at };
    notes.set(note.id, note);
    changed();
    return { outcome: MEMORY_OUTCOME.SAVED, note };
  }

  function forget({ projectKey, id }) {
    const note = notes.get(id);
    if (!note || note.projectKey !== projectKey) return { outcome: MEMORY_OUTCOME.NOT_FOUND };
    notes.delete(id);
    changed();
    return { outcome: MEMORY_OUTCOME.SAVED };
  }

  function counts() {
    const perProject = {};
    for (const note of notes.values()) perProject[note.projectKey] = (perProject[note.projectKey] ?? 0) + 1;
    return perProject;
  }

  return {
    save,
    forget,
    notesOf,
    all: () => [...notes.values()].sort(byPinnedThenRecent),
    counts,
    version: () => version,
    snapshot: () => ({ notes: [...notes.values()] }),
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
