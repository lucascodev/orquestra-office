import { toolboxItemsFrom } from "./toolbox-items.js";

const PROJECT_LIMIT = 200;
const NEVER = 0;

const shelfFrom = (saved) => ({ updatedAt: Number.isFinite(saved?.updatedAt) ? saved.updatedAt : NEVER, items: toolboxItemsFrom(saved?.items) });
const savedProjectsOf = (saved) => (saved?.projects && typeof saved.projects === "object" ? Object.entries(saved.projects) : []);
const oldestFirst = ([, a], [, b]) => a.updatedAt - b.updatedAt;

// Items shared by every project (the user's own and the plugins') are kept once, as the last session reported them.
export function createToolboxBook({ saved = null } = {}) {
  let shared = shelfFrom(saved?.shared);
  const projects = new Map(savedProjectsOf(saved).map(([key, shelf]) => [key, shelfFrom(shelf)]));
  const listeners = new Set();

  const emit = () => listeners.forEach((listener) => listener());

  function dropOldestPastLimit() {
    const excess = [...projects].sort(oldestFirst).slice(0, Math.max(0, projects.size - PROJECT_LIMIT));
    excess.forEach(([key]) => projects.delete(key));
  }

  return {
    record({ projectKey, project, shared: sharedItems, at }) {
      shared = { updatedAt: at, items: toolboxItemsFrom(sharedItems) };
      projects.set(projectKey, { updatedAt: at, items: toolboxItemsFrom(project) });
      dropOldestPastLimit();
      emit();
    },
    forgetUnless(isKept) {
      const forgotten = [...projects.keys()].filter((key) => !isKept(key));
      if (forgotten.length === 0) return;
      forgotten.forEach((key) => projects.delete(key));
      emit();
    },
    view: () => structuredClone({ shared, projects: [...projects].map(([key, shelf]) => ({ key, ...shelf })) }),
    snapshot: () => structuredClone({ shared, projects: Object.fromEntries(projects) }),
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
