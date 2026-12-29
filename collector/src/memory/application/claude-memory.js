import { claudeMemoryNotesOf } from "../domain/claude-memory-notes.js";
import { createClaudeProjectFinder } from "../domain/claude-memory-projects.js";

const byRecent = (a, b) => b.updatedAt - a.updatedAt;
const stampOf = (notes) => JSON.stringify(notes.map(({ id, projectKey, title, updatedAt, text }) => [id, projectKey, title, updatedAt, text.length]));

/**
 * What Claude Code remembers of each project by itself. The office only reads it: the files are the agent's to write, and
 * a session already receives them from Claude Code.
 */
export function createClaudeMemory({ readFolders, knownProjectKeys = () => [] }) {
  const listeners = new Set();
  let notes = [];
  let stamp = stampOf(notes);
  let version = 0;
  let reading = null;

  async function readAgain() {
    const folders = await readFolders();
    const projectKeyOfFolder = createClaudeProjectFinder(folders, knownProjectKeys());
    const found = folders.flatMap((folder) => claudeMemoryNotesOf(folder, projectKeyOfFolder(folder.folder))).sort(byRecent);
    const foundStamp = stampOf(found);
    if (foundStamp === stamp) return;
    notes = found;
    stamp = foundStamp;
    version += 1;
    listeners.forEach((listener) => listener());
  }

  return {
    /** Reads the folders again; two calls at once share one reading. */
    refresh: () => (reading ??= readAgain().finally(() => { reading = null; })),
    all: () => notes,
    notesOf: (projectKey) => notes.filter((note) => note.projectKey === projectKey),
    version: () => version,
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
