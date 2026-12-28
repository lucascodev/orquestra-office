import { libraryDocsFrom } from "./library-docs.js";

const NEVER = 0;
// Everything is written to disk as one file, so the projects heard from longest ago give way.
const TOTAL_TEXT_LIMIT = 12_000_000;

const shelfFrom = (saved) => ({ updatedAt: Number.isFinite(saved?.updatedAt) ? saved.updatedAt : NEVER, docs: libraryDocsFrom(saved?.docs) });
const savedProjectsOf = (saved) => (saved?.projects && typeof saved.projects === "object" ? Object.entries(saved.projects) : []);
const newestFirst = ([, a], [, b]) => b.updatedAt - a.updatedAt;
const lengthOf = ({ docs }) => docs.reduce((sum, { text }) => sum + text.length, 0);

/** The documentation of each project, as its last session found it. */
export function createLibraryBook({ saved = null, totalTextLimit = TOTAL_TEXT_LIMIT } = {}) {
  const projects = new Map(savedProjectsOf(saved).map(([key, shelf]) => [key, shelfFrom(shelf)]));
  const listeners = new Set();

  const emit = () => listeners.forEach((listener) => listener());

  function dropOldestPastLimit() {
    let total = 0;
    for (const [key, shelf] of [...projects].sort(newestFirst)) {
      total += lengthOf(shelf);
      if (total > totalTextLimit) projects.delete(key);
    }
  }

  return {
    record({ projectKey, docs, at }) {
      projects.set(projectKey, { updatedAt: at, docs: libraryDocsFrom(docs) });
      dropOldestPastLimit();
      emit();
    },
    forgetUnless(isKept) {
      const forgotten = [...projects.keys()].filter((key) => !isKept(key));
      if (forgotten.length === 0) return;
      forgotten.forEach((key) => projects.delete(key));
      emit();
    },
    counts: () => Object.fromEntries([...projects].map(([key, { docs }]) => [key, docs.length])),
    shelves: () => [...projects].map(([key, { updatedAt, docs }]) => ({ key, updatedAt, docs: docs.map(({ path, title }) => ({ path, title })) })),
    docsOf: (projectKey) => (projects.get(projectKey)?.docs ?? []).map((doc) => ({ ...doc })),
    docOf(projectKey, path) {
      const doc = projects.get(projectKey)?.docs.find((candidate) => candidate.path === path);
      return doc ? { ...doc } : null;
    },
    snapshot: () => structuredClone({ projects: Object.fromEntries(projects) }),
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
