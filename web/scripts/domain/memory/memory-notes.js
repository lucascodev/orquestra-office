const WORD = /[\p{L}\p{N}_-]+/gu;

const wordsOf = (text) => (String(text ?? "").toLocaleLowerCase().match(WORD) ?? []).filter((word) => word.length > 1);
const textOf = (note) => `${note.title} ${note.text} ${note.tags.join(" ")}`.toLocaleLowerCase();

/** The notes the memory screen shows: of one project or all, and only those with every word searched. */
export function visibleNotes(notes, { projectKey = null, query = "" } = {}) {
  const words = wordsOf(query);
  return notes.filter((note) => (!projectKey || note.projectKey === projectKey) && words.every((word) => textOf(note).includes(word)));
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
