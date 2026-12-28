import { ORQUESTRA, PLATFORMER, PROJECT_NAMES, STORE } from "./demo-projects.js";
import { DEMO_NOTES } from "./text/memory.js";

const MIN = 60_000;
const NOTED_PROJECTS = [ORQUESTRA, STORE, PLATFORMER];

const SAMPLE = [
  [ORQUESTRA, DEMO_NOTES.layers, true, "person"],
  [ORQUESTRA, DEMO_NOTES.tests, false, "agent"],
  [ORQUESTRA, DEMO_NOTES.hooks, false, "agent"],
  [ORQUESTRA, DEMO_NOTES.commits, true, "person"],
  [ORQUESTRA, DEMO_NOTES.language, false, "claude", "feedback"],
  [ORQUESTRA, DEMO_NOTES.release, false, "claude", "project"],
  [STORE, DEMO_NOTES.orders, false, "claude", "reference"],
  [STORE, DEMO_NOTES.checkout, false, "agent"],
  [STORE, DEMO_NOTES.staging, true, "agent"],
  [STORE, DEMO_NOTES.database, false, "person"],
  [PLATFORMER, DEMO_NOTES.physics, true, "agent"],
  [PLATFORMER, DEMO_NOTES.targets, false, "person"],
];

let nextId = 0;

/** The demo's memory: a few notes in three projects, kept in the page and changed like the collector's. */
export function createDemoMemory(now = Date.now()) {
  let notes = SAMPLE.map(([projectKey, [title, text, tags], isPinned, source, kind = null], index) => ({
    id: `demo-note-${(nextId += 1)}`, projectKey, title, text, tags, isPinned, source, kind, author: null, createdAt: now - (index + 1) * 40 * MIN, updatedAt: now - (index + 1) * 40 * MIN,
  }));
  let version = 1;

  const counts = () => notes.reduce((all, note) => ({ ...all, [note.projectKey]: (all[note.projectKey] ?? 0) + 1 }), {});

  return {
    view: () => ({ counts: counts(), version }),
    load: () => ({ notes: notes.map((note) => ({ ...note, tags: [...note.tags] })), projectNames: Object.fromEntries(NOTED_PROJECTS.map((key) => [key, PROJECT_NAMES[key]])) }),
    save(projectKey, { id = null, title, text, tags = [], isPinned }) {
      if (!String(title ?? "").trim() || !String(text ?? "").trim()) return { error: "invalid" };
      const existing = id ? notes.find((note) => note.id === id) : null;
      const note = { ...(existing ?? { id: `demo-note-${(nextId += 1)}`, projectKey, source: "person", kind: null, author: null, createdAt: Date.now() }), title: title.trim(), text: text.trim(), tags, isPinned: isPinned === true, updatedAt: Date.now() };
      notes = existing ? notes.map((item) => (item.id === id ? note : item)) : [...notes, note];
      version += 1;
      return { note };
    },
    forget(id) {
      const before = notes.length;
      notes = notes.filter((note) => note.id !== id);
      version += 1;
      return notes.length < before;
    },
  };
}
