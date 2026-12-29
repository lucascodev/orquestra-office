const CLAUDE_SOURCE = "claude";

/** Claude Code writes its own notes; the office only shows them. */
export const isKeptByClaude = (note) => note.source === CLAUDE_SOURCE;

/** The projects to filter by: the ones with notes, by name, and the one asked for even while it has none. */
export function filterProjects(withNotes, officeProjects, projectKey) {
  if (!projectKey || withNotes.some(({ key }) => key === projectKey)) return withNotes;
  const name = officeProjects.find(({ key }) => key === projectKey)?.name ?? projectKey;
  return [...withNotes, { key: projectKey, name, count: 0 }];
}

/** The projects that have notes, by name, for the project filter. */
export function memoryProjects(notes, projectNames = {}) {
  const keys = [...new Set(notes.map((note) => note.projectKey))];
  const nameOf = (key) => (Object.hasOwn(projectNames, key) && projectNames[key]) || key.split("/").filter(Boolean).at(-1) || key;
  return keys.map((key) => ({ key, name: nameOf(key), count: notes.filter((note) => note.projectKey === key).length }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

const TAG_SPLIT = /[,\s]+/;

/** The tags typed in the note form, as the collector keeps them. */
export const tagsFromField = (text) => String(text ?? "").split(TAG_SPLIT).map((tag) => tag.replace(/^#/, "").trim()).filter(Boolean);
